import admin from "firebase-admin";
import { NextResponse } from "next/server";
import { getAdminFirestore, requireSuperAdmin } from "@/lib/firebase-admin";

/**
 * POST /api/admin/redemptions/process
 * Atomic server-side cash redemption approval/payout or rejection.
 */
export async function POST(req: Request) {
  try {
    const caller = await requireSuperAdmin(req);
    const body = (await req.json()) as {
      requestId: string;
      decision: "paid" | "rejected";
      utrReference?: string;
      note?: string;
    };

    if (!body.requestId) {
      return NextResponse.json({ error: "Missing requestId." }, { status: 400 });
    }

    const db = getAdminFirestore();
    const reqRef = db.collection("cashRedemptionRequests").doc(body.requestId);

    const result = await db.runTransaction(async (tx) => {
      const snap = await tx.get(reqRef);
      if (!snap.exists) throw new Error("Redemption request not found.");
      const data = snap.data()!;
      if (data.status !== "pending") {
        throw new Error(`Request already processed (status: ${data.status}).`);
      }

      const userId = String(data.userId);
      const amountPaise = Math.max(0, Math.round(Number(data.amountPaise || 0)));
      const walletRef = db.collection("loyaltyWallets").doc(userId);
      const walletSnap = await tx.get(walletRef);
      const wallet = walletSnap.exists ? walletSnap.data()! : {};
      const currentAvail = Number(wallet.availablePaise || 0);

      if (body.decision === "rejected") {
        const note = body.note || "Rejected by Super Admin";
        tx.update(reqRef, {
          status: "rejected",
          note,
          processedBy: caller.uid,
          processedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        tx.set(db.collection("notifications").doc(), {
          userId,
          title: `Cash Redemption Declined · ₹${(amountPaise / 100).toFixed(2)}`,
          body: `Your cash payout request of ₹${(amountPaise / 100).toFixed(2)} was declined. Note: ${note}.`,
          type: "payout_rejected",
          read: false,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        return { status: "rejected" };
      }

      if (currentAvail < amountPaise) {
        throw new Error("Insufficient available wallet balance for payout.");
      }

      const nextAvail = currentAvail - amountPaise;
      const nextRedeemed = Number(wallet.redeemedPaise || 0) + amountPaise;

      tx.set(
        walletRef,
        {
          availablePaise: nextAvail,
          redeemedPaise: nextRedeemed,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

      tx.set(db.collection("loyaltyTransactions").doc(), {
        userId,
        type: "debit",
        amountPaise,
        description: `Cash Payout (${data.payoutMethod || "Cash/UPI"})${body.utrReference ? ` · Ref ${body.utrReference}` : ""}`,
        balanceAfterPaise: nextAvail,
        createdBy: caller.uid,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      tx.update(reqRef, {
        status: "paid",
        utrReference: body.utrReference || "",
        processedBy: caller.uid,
        processedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      tx.set(db.collection("notifications").doc(), {
        userId,
        title: `Cash Payout Completed · ₹${(amountPaise / 100).toFixed(2)}`,
        body: `₹${(amountPaise / 100).toFixed(2)} has been paid via ${data.payoutMethod || "Cash/UPI"}${body.utrReference ? ` (Ref: ${body.utrReference})` : ""}.`,
        type: "payout_paid",
        read: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      tx.set(db.collection("auditLogs").doc(), {
        actorUid: caller.uid,
        event: "cash_redemption_paid",
        targetReference: body.requestId,
        amountPaise,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      return { status: "paid", availablePaise: nextAvail };
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Redemption processing failed.";
    const status = msg.startsWith("Unauthorized") ? 401 : msg.startsWith("Forbidden") ? 403 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
