import admin from "firebase-admin";
import { NextResponse } from "next/server";
import { getAdminFirestore, requireSuperAdmin } from "@/lib/firebase-admin";

function formatValid10Years(baseDate: Date): string {
  const valid = new Date(
    baseDate.getFullYear() + 10,
    baseDate.getMonth(),
    baseDate.getDate()
  );
  return valid.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * POST /api/admin/users/status
 * Updates a plumber's approval/suspension status AND syncs their public
 * QR verification card at /publicStaffVerifications/WT-PLB-<UID6> with ZERO private PII.
 */
export async function POST(req: Request) {
  try {
    const caller = await requireSuperAdmin(req);
    const body = (await req.json()) as {
      uid: string;
      status: "approved" | "rejected" | "suspended";
    };

    const uid = String(body.uid || "").trim();
    const status = body.status;
    if (!uid || !["approved", "rejected", "suspended"].includes(status)) {
      return NextResponse.json({ error: "Invalid uid or status." }, { status: 400 });
    }

    const db = getAdminFirestore();
    const userRef = db.collection("users").doc(uid);
    const userSnap = await userRef.get();
    const userData = userSnap.data() ?? {};

    const now = new Date();
    await userRef.set(
      {
        status,
        ...(status === "approved"
          ? { approvedAt: admin.firestore.FieldValue.serverTimestamp() }
          : {}),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    const shortCode = uid.slice(0, 6).toUpperCase();
    const memberId = `WT-PLB-${shortCode}`;
    await db
      .collection("publicStaffVerifications")
      .doc(memberId)
      .set(
        {
          subjectUid: uid,
          cardType: "plumber_privilege",
          cardCode: memberId,
          fullName: String(userData.fullName || "WARBA Plumber"),
          designation: "Registered Plumber",
          department: "Authorized Trade Member (Not an Employee)",
          branch: "Muttanchery Road, Pullaloor, Calicut",
          photoUrl: String(userData.photoUrl || ""),
          issuedOn: now.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
          validUntil: formatValid10Years(now),
          status: status === "approved" ? "active" : "revoked",
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

    if (status === "approved") {
      await db.collection("notifications").add({
        userId: uid,
        title: "Account Approved · Welcome to WARBA TRADERS!",
        body: `Your Registered Plumber account and Privilege Card (${memberId}) are now active. Upload purchase bills to earn 1% cash rewards.`,
        type: "account_approved",
        read: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    await db.collection("auditLogs").add({
      actorUid: caller.uid,
      event: `plumber_status_${status}`,
      targetReference: memberId,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ ok: true, uid, status, memberId });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update status.";
    const code = msg.startsWith("Unauthorized")
      ? 401
      : msg.startsWith("Forbidden")
        ? 403
        : 400;
    return NextResponse.json({ error: msg }, { status: code });
  }
}
