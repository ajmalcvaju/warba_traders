import * as admin from "firebase-admin";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { z } from "zod";

const ApproveUserPayload = z.object({
  targetUserId: z.string().min(3),
  decision: z.enum(["approved", "rejected", "suspended"]),
  remarks: z.string().max(400).optional(),
});

export const approveOrRejectUser = onCall(async (request) => {
  const caller = request.auth;
  if (!caller || caller.token.admin !== true) {
    throw new HttpsError("permission-denied", "Administrator access required.");
  }

  const allowedRoles = ["super_admin", "verification_manager"];
  if (!allowedRoles.includes(String(caller.token.adminRole ?? ""))) {
    throw new HttpsError("permission-denied", "Insufficient role for user approvals.");
  }

  const parsed = ApproveUserPayload.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError("invalid-argument", "Invalid user approval payload.");
  }

  const { targetUserId, decision, remarks } = parsed.data;
  const db = admin.firestore();
  const userRef = db.collection("users").doc(targetUserId);
  const walletRef = db.collection("loyaltyWallets").doc(targetUserId);
  const auditRef = db.collection("auditLogs").doc();

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists) {
      throw new HttpsError("not-found", "Target user profile not found.");
    }

    tx.update(userRef, {
      accountStatus: decision,
      statusRemarks: remarks ?? "",
      reviewedBy: caller.uid,
      reviewedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    if (decision === "approved") {
      const walletSnap = await tx.get(walletRef);
      if (!walletSnap.exists) {
        tx.set(walletRef, {
          userId: targetUserId,
          availablePaise: 0,
          pendingPaise: 0,
          reservedPaise: 0,
          lifetimeEarnedPaise: 0,
          totalRedeemedPaise: 0,
          schemaVersion: 1,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
    }

    tx.set(auditRef, {
      actorUid: caller.uid,
      actorRole: caller.token.adminRole,
      event: `user_${decision}`,
      targetReference: targetUserId,
      remarks: remarks ?? "",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  });

  // Sync custom claims so Firestore & Storage rules immediately reflect approval
  const existingUser = await admin.auth().getUser(targetUserId);
  await admin.auth().setCustomUserClaims(targetUserId, {
    ...(existingUser.customClaims ?? {}),
    accountStatus: decision,
  });

  return { ok: true, targetUserId, decision };
});
