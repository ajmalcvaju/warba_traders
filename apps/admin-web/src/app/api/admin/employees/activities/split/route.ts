import admin from "firebase-admin";
import { NextResponse } from "next/server";
import { getAdminFirestore, requireSuperAdmin } from "@/lib/firebase-admin";

interface SplitRecipientInput {
  employeeId: string;
  employeeUid?: string;
  employeeName: string;
  employeeCode: string;
}

interface SplitIncentiveBody {
  totalAmountPaise: number;
  splitMode: "equal_pool" | "per_person";
  targetScope: "all" | "selected" | "all_except";
  activityDate: string;
  narration: string;
  recipients: SplitRecipientInput[];
}

/**
 * POST /api/admin/employees/activities/split
 * Splits an incentive amount across All / Selected / All-Except employees,
 * logs an "Incentive Split" entry in /employeeActivities for each recipient,
 * and atomically credits each app-linked employee's live loyalty wallet.
 */
export async function POST(req: Request) {
  try {
    const caller = await requireSuperAdmin(req);
    const body = (await req.json()) as Partial<SplitIncentiveBody>;

    const recipients = Array.isArray(body.recipients)
      ? body.recipients.filter((r) => r && r.employeeId && r.employeeName)
      : [];
    const totalInputPaise = Math.max(0, Math.round(Number(body.totalAmountPaise ?? 0)));
    const splitMode = body.splitMode === "per_person" ? "per_person" : "equal_pool";
    const targetScope =
      body.targetScope === "selected" || body.targetScope === "all_except"
        ? body.targetScope
        : "all";
    const activityDate =
      String(body.activityDate ?? "").trim() || new Date().toISOString().slice(0, 10);
    const narration = String(body.narration ?? "").trim();

    if (recipients.length === 0) {
      return NextResponse.json(
        { error: "Please select at least one employee to receive the incentive." },
        { status: 400 }
      );
    }
    if (totalInputPaise <= 0) {
      return NextResponse.json(
        { error: "Please enter an incentive amount greater than ₹0." },
        { status: 400 }
      );
    }

    // Compute exact integer-paise share for each recipient (zero rounding loss on equal_pool)
    const count = recipients.length;
    const baseSharePaise =
      splitMode === "per_person"
        ? totalInputPaise
        : Math.floor(totalInputPaise / count);
    const remainderPaise =
      splitMode === "per_person" ? 0 : totalInputPaise - baseSharePaise * count;

    if (baseSharePaise <= 0) {
      return NextResponse.json(
        { error: "Incentive amount is too small to split across the selected employees." },
        { status: 400 }
      );
    }

    const db = getAdminFirestore();
    const splitGroupId = `SPLIT_${Date.now()}`;
    const totalDistributedPaise =
      splitMode === "per_person" ? totalInputPaise * count : totalInputPaise;
    let creditedCount = 0;

    await db.runTransaction(async (tx) => {
      // 1. Read all existing wallets upfront (Firestore transactions require all reads before writes)
      const walletDocs = new Map<
        string,
        {
          ref: admin.firestore.DocumentReference;
          data: admin.firestore.DocumentData;
        }
      >();

      for (const r of recipients) {
        const uid =
          typeof r.employeeUid === "string" && r.employeeUid.trim().length > 0
            ? r.employeeUid.trim()
            : undefined;
        if (uid && !walletDocs.has(uid)) {
          const wRef = db.collection("loyaltyWallets").doc(uid);
          const wSnap = await tx.get(wRef);
          walletDocs.set(uid, {
            ref: wRef,
            data: wSnap.exists ? wSnap.data()! : {},
          });
        }
      }

      // 2. Write activity, wallet credit, transaction, and notification for each recipient
      for (let i = 0; i < recipients.length; i++) {
        const r = recipients[i];
        const sharePaise = baseSharePaise + (i < remainderPaise ? 1 : 0);
        const uid =
          typeof r.employeeUid === "string" && r.employeeUid.trim().length > 0
            ? r.employeeUid.trim()
            : undefined;
        const willCreditWallet = Boolean(uid) && sharePaise > 0;
        const activityRef = db.collection("employeeActivities").doc();

        const scopeNote =
          splitMode === "equal_pool" && count > 1
            ? `Split of ₹${(totalDistributedPaise / 100).toFixed(2)} across ${count} employees`
            : `Incentive for ${count} employee${count === 1 ? "" : "s"}`;
        const fullNarration = narration
          ? `${narration} (${scopeNote})`
          : scopeNote;

        tx.set(activityRef, {
          employeeId: r.employeeId,
          ...(uid ? { employeeUid: uid } : {}),
          employeeName: r.employeeName,
          employeeCode: r.employeeCode,
          activityType: "Incentive Split",
          activityDate,
          salesValuePaise: 0,
          narration: fullNarration,
          rewardPaise: sharePaise,
          walletCredited: willCreditWallet,
          splitGroupId,
          splitMode,
          splitScope: targetScope,
          splitTotalPaise: totalDistributedPaise,
          splitRecipientCount: count,
          createdBy: caller.uid,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        if (willCreditWallet && uid) {
          const entry = walletDocs.get(uid)!;
          const w = entry.data;
          const nextAvail = Number(w.availablePaise ?? 0) + sharePaise;
          const nextLife = Number(w.lifetimePaise ?? 0) + sharePaise;
          w.availablePaise = nextAvail;
          w.lifetimePaise = nextLife;

          tx.set(
            entry.ref,
            {
              userId: uid,
              availablePaise: nextAvail,
              lifetimePaise: nextLife,
              pendingPaise: Number(w.pendingPaise ?? 0),
              reservedPaise: Number(w.reservedPaise ?? 0),
              redeemedPaise: Number(w.redeemedPaise ?? 0),
              updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            },
            { merge: true }
          );

          tx.set(db.collection("loyaltyTransactions").doc(), {
            userId: uid,
            type: "employee_activity_credit",
            activityId: activityRef.id,
            activityType: "Incentive Split",
            salesValuePaise: 0,
            rewardPaise: sharePaise,
            title: "Incentive Split Credit",
            subtitle: fullNarration,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
          });

          tx.set(db.collection("notifications").doc(), {
            userId: uid,
            title: `₹${(sharePaise / 100).toFixed(2)} Credited · Incentive Split`,
            body: `WARBA TRADERS credited ₹${(sharePaise / 100).toFixed(2)} to your reward wallet.${narration ? ` Note: ${narration}` : ""}`,
            type: "employee_activity_credit",
            read: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
          });

          creditedCount += 1;
        }
      }

      tx.set(db.collection("auditLogs").doc(), {
        actorUid: caller.uid,
        event: "employee_incentive_split",
        targetReference: `${count} employees (${targetScope})`,
        rewardPaise: totalDistributedPaise,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    return NextResponse.json({
      ok: true,
      splitGroupId,
      recipientCount: count,
      creditedCount,
      totalDistributedPaise,
      perPersonPaise: baseSharePaise,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to split incentive.";
    const status = message.toLowerCase().includes("unauthorized") ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
