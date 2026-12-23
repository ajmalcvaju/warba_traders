import admin from "firebase-admin";
import { NextResponse } from "next/server";
import { getAdminFirestore, requireSuperAdmin } from "@/lib/firebase-admin";

function buildCanonicalBillKey(billNo: string) {
  const normNo = billNo.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  return `WARBA_EST_${normNo}`;
}

/**
 * POST /api/admin/invoices/verify
 * Atomic server-side verification & 1% integer-paise wallet credit (post-discount Bill Amount).
 */
export async function POST(req: Request) {
  try {
    const caller = await requireSuperAdmin(req);
    const body = (await req.json()) as {
      invoiceId: string;
      decision: "approve" | "reject";
      billNumber: string;
      billDate: string;
      billAmountPaise: number;
      rejectionReason?: string;
    };

    if (!body.invoiceId || !body.billNumber) {
      return NextResponse.json({ error: "Missing invoiceId or billNumber." }, { status: 400 });
    }

    const db = getAdminFirestore();
    const invoiceRef = db.collection("purchaseInvoices").doc(body.invoiceId);

    const result = await db.runTransaction(async (tx) => {
      const invSnap = await tx.get(invoiceRef);
      if (!invSnap.exists) {
        throw new Error("Invoice document not found.");
      }
      const inv = invSnap.data()!;
      if (inv.status !== "pending_review") {
        throw new Error(`Invoice already processed (status: ${inv.status}).`);
      }

      if (body.decision === "reject") {
        const reason = body.rejectionReason || "Rejected by Super Admin";
        tx.update(invoiceRef, {
          status: "rejected",
          rejectionReason: reason,
          verifiedBy: caller.uid,
          verifiedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        tx.set(db.collection("notifications").doc(), {
          userId: String(inv.userId),
          title: `Purchase Bill Rejected · #${body.billNumber}`,
          body: `Your ESTIMATE #${body.billNumber} was rejected by WARBA TRADERS. Reason: ${reason}.`,
          type: "bill_rejected",
          read: false,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        tx.set(db.collection("auditLogs").doc(), {
          actorUid: caller.uid,
          event: "invoice_rejected",
          targetReference: body.billNumber,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        return { status: "rejected", rewardPaise: 0 };
      }

      // Duplicate invoice guard via date-independent Bill No + OCR Bill No + Image Hashes
      const lockKeys = new Set<string>();
      lockKeys.add(buildCanonicalBillKey(body.billNumber));
      if (typeof inv.ocrBillNumber === "string" && inv.ocrBillNumber.trim().length >= 3) {
        lockKeys.add(buildCanonicalBillKey(inv.ocrBillNumber));
      }
      if (typeof inv.ocrFingerprint === "string" && inv.ocrFingerprint.trim().length > 0) {
        lockKeys.add(`OCR_${inv.ocrFingerprint.trim()}`);
      }
      if (Array.isArray(inv.imageHashes)) {
        for (const h of inv.imageHashes) {
          if (typeof h === "string" && h.trim().length > 0) {
            lockKeys.add(`IMG_${h.trim()}`);
          }
        }
      }

      const lockRefs = Array.from(lockKeys).map((k) =>
        db.collection("invoiceRegistry").doc(k)
      );
      for (const ref of lockRefs) {
        const snap = await tx.get(ref);
        if (snap.exists) {
          throw new Error(
            `Duplicate invoice detected: Bill #${body.billNumber} (or identical OCR/photo) was already credited.`
          );
        }
      }

      const eligiblePaise = Math.max(0, Math.round(Number(body.billAmountPaise || 0)));
      // Authoritative 1% (100 bps) in integer paise on post-discount Bill Amount
      const rewardPaise = Math.floor((eligiblePaise * 100) / 10000);
      const userId = String(inv.userId);
      const walletRef = db.collection("loyaltyWallets").doc(userId);
      const walletSnap = await tx.get(walletRef);
      const prev = walletSnap.exists ? walletSnap.data()! : {};

      const nextAvailable = Number(prev.availablePaise || 0) + rewardPaise;
      const nextLifetime = Number(prev.lifetimePaise || 0) + rewardPaise;

      for (const ref of lockRefs) {
        tx.set(ref, {
          invoiceId: body.invoiceId,
          billNumber: body.billNumber,
          userId,
          rewardPaise,
          creditedBy: caller.uid,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }

      tx.set(
        walletRef,
        {
          userId,
          availablePaise: nextAvailable,
          pendingPaise: Number(prev.pendingPaise || 0),
          reservedPaise: Number(prev.reservedPaise || 0),
          lifetimePaise: nextLifetime,
          redeemedPaise: Number(prev.redeemedPaise || 0),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

      tx.set(db.collection("loyaltyTransactions").doc(), {
        userId,
        type: "credit",
        amountPaise: rewardPaise,
        billNumber: body.billNumber,
        invoiceId: body.invoiceId,
        description: `1% Reward · ESTIMATE #${body.billNumber}`,
        balanceAfterPaise: nextAvailable,
        createdBy: caller.uid,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      tx.update(invoiceRef, {
        status: "approved",
        billNumber: body.billNumber,
        billDate: body.billDate,
        billAmountPaise: eligiblePaise,
        rewardPaise,
        verifiedBy: caller.uid,
        verifiedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      tx.set(db.collection("notifications").doc(), {
        userId,
        title: `Reward Credited · ₹${(rewardPaise / 100).toFixed(2)}`,
        body: `Your ESTIMATE #${body.billNumber} was verified! ₹${(rewardPaise / 100).toFixed(2)} (1% reward) has been credited to your loyalty wallet.`,
        type: "bill_approved",
        read: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      tx.set(db.collection("auditLogs").doc(), {
        actorUid: caller.uid,
        event: "invoice_approved_reward_credited",
        targetReference: body.billNumber,
        rewardPaise,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      return { status: "approved", rewardPaise, availablePaise: nextAvailable };
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Invoice verification failed.";
    const status = msg.startsWith("Unauthorized") ? 401 : msg.startsWith("Forbidden") ? 403 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
