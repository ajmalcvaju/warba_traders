import admin from "firebase-admin";
import { NextResponse } from "next/server";
import { getAdminFirestore, requireSuperAdmin } from "@/lib/firebase-admin";

export interface CreateActivityBody {
  employeeId: string;
  employeeUid?: string;
  employeeName: string;
  employeeCode: string;
  activityType: string;
  activityDate: string;
  salesValuePaise: number;
  narration: string;
  creditReward: boolean;
  rewardPaise: number;
  rewardRatePercent?: number;
}

/**
 * GET /api/admin/employees/activities
 * Lists employee activities ordered by creation time descending.
 */
export async function GET(req: Request) {
  try {
    await requireSuperAdmin(req);
    const db = getAdminFirestore();
    const snap = await db
      .collection("employeeActivities")
      .orderBy("createdAt", "desc")
      .limit(300)
      .get();

    const activities = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        employeeId: String(data.employeeId ?? ""),
        employeeUid: typeof data.employeeUid === "string" ? data.employeeUid : undefined,
        employeeName: String(data.employeeName ?? ""),
        employeeCode: String(data.employeeCode ?? ""),
        activityType: String(data.activityType ?? "Other"),
        activityDate: String(data.activityDate ?? ""),
        salesValuePaise: Number(data.salesValuePaise ?? 0),
        narration: String(data.narration ?? ""),
        rewardPaise: Number(data.rewardPaise ?? 0),
        rewardRatePercent:
          typeof data.rewardRatePercent === "number" ? data.rewardRatePercent : undefined,
        walletCredited: Boolean(data.walletCredited),
        createdBy: String(data.createdBy ?? ""),
        createdAtSeconds:
          data.createdAt && typeof data.createdAt.seconds === "number"
            ? data.createdAt.seconds
            : undefined,
      };
    });

    return NextResponse.json({ ok: true, activities });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load employee activities.";
    const status = message.toLowerCase().includes("unauthorized") ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

/**
 * POST /api/admin/employees/activities
 * Creates an employee activity log (Sales, Unloading, Loading, Delivery, etc.)
 * and optionally credits the employee's live loyalty wallet atomically.
 */
export async function POST(req: Request) {
  try {
    const caller = await requireSuperAdmin(req);
    const body = (await req.json()) as Partial<CreateActivityBody>;

    const employeeId = String(body.employeeId ?? "").trim();
    const employeeUid =
      typeof body.employeeUid === "string" && body.employeeUid.trim().length > 0
        ? body.employeeUid.trim()
        : undefined;
    const employeeName = String(body.employeeName ?? "").trim();
    const employeeCode = String(body.employeeCode ?? "").trim();
    const activityType = String(body.activityType ?? "").trim();
    const activityDate =
      String(body.activityDate ?? "").trim() || new Date().toISOString().slice(0, 10);
    const narration = String(body.narration ?? "").trim();
    const salesValuePaise = Math.max(0, Math.round(Number(body.salesValuePaise ?? 0)));
    const requestedRewardPaise = Math.max(0, Math.round(Number(body.rewardPaise ?? 0)));
    const shouldCreditWallet =
      Boolean(body.creditReward) && Boolean(employeeUid) && requestedRewardPaise > 0;
    const rewardPaise = Boolean(body.creditReward) ? requestedRewardPaise : 0;
    const rewardRatePercent =
      typeof body.rewardRatePercent === "number" && Number.isFinite(body.rewardRatePercent)
        ? Number(body.rewardRatePercent.toFixed(2))
        : salesValuePaise > 0 && rewardPaise > 0
          ? Number(((rewardPaise / salesValuePaise) * 100).toFixed(2))
          : undefined;

    if (!employeeId || !employeeName) {
      return NextResponse.json({ error: "Please select an employee." }, { status: 400 });
    }
    if (!activityType) {
      return NextResponse.json({ error: "Please select an activity type." }, { status: 400 });
    }
    if (!narration && salesValuePaise <= 0) {
      return NextResponse.json(
        { error: "Please enter a narration or sales value for this activity." },
        { status: 400 }
      );
    }

    const db = getAdminFirestore();
    const activityRef = db.collection("employeeActivities").doc();

    await db.runTransaction(async (tx) => {
      let existingAvail = 0;
      let existingLifetime = 0;
      let existingPending = 0;
      let existingReserved = 0;
      let existingRedeemed = 0;
      const walletRef = employeeUid
        ? db.collection("loyaltyWallets").doc(employeeUid)
        : null;

      if (shouldCreditWallet && walletRef) {
        const wSnap = await tx.get(walletRef);
        const w = wSnap.exists ? wSnap.data()! : {};
        existingAvail = Number(w.availablePaise ?? 0);
        existingLifetime = Number(w.lifetimePaise ?? 0);
        existingPending = Number(w.pendingPaise ?? 0);
        existingReserved = Number(w.reservedPaise ?? 0);
        existingRedeemed = Number(w.redeemedPaise ?? 0);
      }

      tx.set(activityRef, {
        employeeId,
        ...(employeeUid ? { employeeUid } : {}),
        employeeName,
        employeeCode,
        activityType,
        activityDate,
        salesValuePaise,
        narration,
        rewardPaise,
        ...(rewardRatePercent !== undefined ? { rewardRatePercent } : {}),
        walletCredited: shouldCreditWallet,
        createdBy: caller.uid,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      if (shouldCreditWallet && walletRef && employeeUid) {
        tx.set(
          walletRef,
          {
            userId: employeeUid,
            availablePaise: existingAvail + rewardPaise,
            lifetimePaise: existingLifetime + rewardPaise,
            pendingPaise: existingPending,
            reservedPaise: existingReserved,
            redeemedPaise: existingRedeemed,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          },
          { merge: true }
        );

        const salesText =
          salesValuePaise > 0
            ? ` (Sales ₹${(salesValuePaise / 100).toFixed(2)})`
            : "";
        tx.set(db.collection("loyaltyTransactions").doc(), {
          userId: employeeUid,
          type: "employee_activity_credit",
          activityId: activityRef.id,
          activityType,
          salesValuePaise,
          rewardPaise,
          ...(rewardRatePercent !== undefined ? { rewardRatePercent } : {}),
          title: `${activityType} Activity Reward`,
          subtitle: narration
            ? `${narration}${salesText}`
            : `Employee activity logged on ${activityDate}${salesText}`,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        tx.set(db.collection("notifications").doc(), {
          userId: employeeUid,
          title: `₹${(rewardPaise / 100).toFixed(2)} Credited · ${activityType}`,
          body: `WARBA TRADERS logged your ${activityType} activity${salesText} and credited ₹${(rewardPaise / 100).toFixed(2)} to your reward wallet.${narration ? ` Note: ${narration}` : ""}`,
          type: "employee_activity_credit",
          read: false,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }

      tx.set(db.collection("auditLogs").doc(), {
        actorUid: caller.uid,
        event: "employee_activity_logged",
        targetReference: `${employeeCode || employeeName} · ${activityType}`,
        amountPaise: salesValuePaise,
        rewardPaise,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    return NextResponse.json({
      ok: true,
      id: activityRef.id,
      walletCredited: shouldCreditWallet,
      rewardPaise,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save employee activity.";
    const status = message.toLowerCase().includes("unauthorized") ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

/**
 * DELETE /api/admin/employees/activities?id=<activityId>
 * Removes an employee activity log entry.
 */
export async function DELETE(req: Request) {
  try {
    const caller = await requireSuperAdmin(req);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ error: "Missing activity id." }, { status: 400 });
    }

    const db = getAdminFirestore();
    const ref = db.collection("employeeActivities").doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Activity not found." }, { status: 404 });
    }
    const data = snap.data()!;
    await ref.delete();

    await db.collection("auditLogs").doc().set({
      actorUid: caller.uid,
      event: "employee_activity_deleted",
      targetReference: `${String(data.employeeName ?? "")} · ${String(data.activityType ?? "")}`,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete activity.";
    const status = message.toLowerCase().includes("unauthorized") ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
