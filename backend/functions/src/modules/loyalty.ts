import * as admin from "firebase-admin";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { z } from "zod";

const VerifyInvoiceSchema = z.object({
  invoiceId: z.string().min(3),
  decision: z.enum(["approved", "rejected", "duplicate_alert", "reupload_requested"]),
  canonicalInvoiceKey: z.string().min(6),
  eligibleAmountPaise: z.number().int().nonnegative(),
  rewardBasisPoints: z.number().int().min(0).max(2000).default(100), // 100 bps = 1%
  rewardRuleVersion: z.string().default("v1-1pct"),
  remarks: z.string().max(400).optional(),
});

const RequestRedemptionSchema = z.object({
  amountPaise: z.number().int().min(50000),
  channel: z.enum(["upi", "bank_transfer", "cash_at_store"]),
  payoutDestinationLabel: z.string().min(3).max(120),
});

const ManualPayoutSchema = z.object({
  redemptionId: z.string().min(3),
  decision: z.enum(["completed", "rejected"]),
  utrReference: z.string().max(80).optional(),
  remarks: z.string().max(500).optional(),
});

export const verifyInvoiceAndCreditReward = onCall(async (request) => {
  const caller = request.auth;
  if (!caller || caller.token.admin !== true) {
    throw new HttpsError("permission-denied", "Administrator access required.");
  }

  const parsed = VerifyInvoiceSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError("invalid-argument", "Invalid invoice verification payload.");
  }

  const {
    invoiceId,
    decision,
    canonicalInvoiceKey,
    eligibleAmountPaise,
    rewardBasisPoints,
    rewardRuleVersion,
    remarks,
  } = parsed.data;
  const db = admin.firestore();
  const invoiceRef = db.collection("purchaseInvoices").doc(invoiceId);
  const registryRef = db.collection("invoiceRegistry").doc(canonicalInvoiceKey);

  const result = await db.runTransaction(async (tx) => {
    const [invSnap, regSnap] = await Promise.all([
      tx.get(invoiceRef),
      tx.get(registryRef),
    ]);
    if (!invSnap.exists) {
      throw new HttpsError("not-found", "Invoice not found.");
    }
    const inv = invSnap.data()!;
    if (inv.status === "approved" || inv.status === "reward_credited") {
      throw new HttpsError("failed-precondition", "Invoice already approved and credited.");
    }
    if (decision === "approved" && regSnap.exists) {
      throw new HttpsError(
        "already-exists",
        `Duplicate invoice detected in registry (${canonicalInvoiceKey}).`
      );
    }

    const rewardPaise =
      decision === "approved"
        ? Math.floor((eligibleAmountPaise * rewardBasisPoints) / 10000)
        : 0;

    tx.update(invoiceRef, {
      status: decision === "approved" ? "reward_credited" : decision,
      canonicalInvoiceKey,
      eligibleAmountPaise,
      rewardPaise,
      rewardRuleVersion,
      verifiedBy: caller.uid,
      verifiedAt: admin.firestore.FieldValue.serverTimestamp(),
      adminRemarks: remarks ?? "",
    });

    if (decision === "approved") {
      tx.set(registryRef, {
        canonicalInvoiceKey,
        invoiceId,
        userId: inv.userId,
        eligibleAmountPaise,
        rewardPaise,
        creditedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    if (decision === "approved" && rewardPaise > 0) {
      const walletRef = db.collection("loyaltyWallets").doc(String(inv.userId));
      const walletSnap = await tx.get(walletRef);
      const currentAvailable = Number(walletSnap.data()?.availablePaise ?? 0);
      const currentLifetime = Number(walletSnap.data()?.lifetimeEarnedPaise ?? 0);

      tx.set(
        walletRef,
        {
          userId: inv.userId,
          availablePaise: currentAvailable + rewardPaise,
          lifetimeEarnedPaise: currentLifetime + rewardPaise,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

      const ledgerRef = db.collection("loyaltyTransactions").doc();
      tx.set(ledgerRef, {
        userId: inv.userId,
        type: "reward_credit",
        amountPaise: rewardPaise,
        invoiceId,
        invoiceNumber: inv.invoiceNumber ?? invoiceId,
        description: `Verified bill reward (${rewardBasisPoints / 100}%)`,
        createdBy: caller.uid,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    const auditRef = db.collection("auditLogs").doc();
    tx.set(auditRef, {
      actorUid: caller.uid,
      event: `invoice_${decision}`,
      targetReference: invoiceId,
      rewardPaise,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { invoiceId, decision, rewardPaise };
  });

  return { ok: true, ...result };
});

export const requestCashRedemption = onCall(async (request) => {
  const caller = request.auth;
  if (!caller || caller.token.accountStatus !== "approved") {
    throw new HttpsError("permission-denied", "Approved account required.");
  }

  const parsed = RequestRedemptionSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError("invalid-argument", "Invalid redemption request.");
  }

  const { amountPaise, channel, payoutDestinationLabel } = parsed.data;
  if (amountPaise % 10000 !== 0) {
    throw new HttpsError("invalid-argument", "Amount must be in multiples of ₹100.");
  }

  const db = admin.firestore();
  const walletRef = db.collection("loyaltyWallets").doc(caller.uid);
  const redemptionRef = db.collection("cashRedemptionRequests").doc();

  await db.runTransaction(async (tx) => {
    const walletSnap = await tx.get(walletRef);
    const available = Number(walletSnap.data()?.availablePaise ?? 0);
    const reserved = Number(walletSnap.data()?.reservedPaise ?? 0);

    if (available < amountPaise) {
      throw new HttpsError("failed-precondition", "Insufficient available reward balance.");
    }

    tx.update(walletRef, {
      availablePaise: available - amountPaise,
      reservedPaise: reserved + amountPaise,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    tx.set(redemptionRef, {
      userId: caller.uid,
      amountPaise,
      channel,
      payoutDestinationLabel,
      status: "processing",
      requestedAt: admin.firestore.FieldValue.serverTimestamp(),
      schemaVersion: 1,
    });

    const ledgerRef = db.collection("loyaltyTransactions").doc();
    tx.set(ledgerRef, {
      userId: caller.uid,
      type: "redemption_reserve",
      amountPaise: -amountPaise,
      redemptionId: redemptionRef.id,
      description: `Cash redemption reserved (${channel})`,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  });

  return { ok: true, redemptionId: redemptionRef.id, status: "processing" };
});

export const recordManualCashPayout = onCall(async (request) => {
  const caller = request.auth;
  if (!caller || caller.token.admin !== true) {
    throw new HttpsError("permission-denied", "Administrator access required.");
  }

  const parsed = ManualPayoutSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError("invalid-argument", "Invalid manual payout payload.");
  }

  const { redemptionId, decision, utrReference, remarks } = parsed.data;
  const db = admin.firestore();
  const redemptionRef = db.collection("cashRedemptionRequests").doc(redemptionId);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(redemptionRef);
    if (!snap.exists) {
      throw new HttpsError("not-found", "Redemption request not found.");
    }
    const req = snap.data()!;
    if (req.status === "completed" || req.status === "rejected") {
      throw new HttpsError("failed-precondition", "Redemption request already finalized.");
    }

    const walletRef = db.collection("loyaltyWallets").doc(String(req.userId));
    const walletSnap = await tx.get(walletRef);
    const available = Number(walletSnap.data()?.availablePaise ?? 0);
    const reserved = Number(walletSnap.data()?.reservedPaise ?? 0);
    const redeemed = Number(walletSnap.data()?.totalRedeemedPaise ?? 0);
    const amountPaise = Number(req.amountPaise);

    if (decision === "completed") {
      tx.update(walletRef, {
        reservedPaise: Math.max(0, reserved - amountPaise),
        totalRedeemedPaise: redeemed + amountPaise,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    } else {
      tx.update(walletRef, {
        reservedPaise: Math.max(0, reserved - amountPaise),
        availablePaise: available + amountPaise,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      const refundLedger = db.collection("loyaltyTransactions").doc();
      tx.set(refundLedger, {
        userId: req.userId,
        type: "redemption_refund",
        amountPaise,
        redemptionId,
        description: "Cash redemption rejected — points refunded",
        createdBy: caller.uid,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    tx.update(redemptionRef, {
      status: decision,
      utrReference: utrReference ?? "",
      adminRemarks: remarks ?? "",
      processedBy: caller.uid,
      processedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    const auditRef = db.collection("auditLogs").doc();
    tx.set(auditRef, {
      actorUid: caller.uid,
      event: `redemption_${decision}`,
      targetReference: redemptionId,
      utrReference: utrReference ?? "",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  });

  return { ok: true, redemptionId, decision };
});
