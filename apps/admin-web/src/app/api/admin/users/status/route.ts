import admin from "firebase-admin";
import { NextResponse } from "next/server";
import { getAdminFirestore, requireSuperAdmin } from "@/lib/firebase-admin";

interface WelcomeBonusHistoryEntry {
  enabled: boolean;
  amountRupees: number;
  changedAtMs: number;
}

function resolvePlumberWelcomeBonusAtRegistration(
  userData: admin.firestore.DocumentData,
  settingsData: admin.firestore.DocumentData | undefined
): { eligible: boolean; amountPaise: number } {
  if (userData.welcomeBonusCredited === true) {
    return { eligible: false, amountPaise: 0 };
  }

  const rawCreatedAt = userData.createdAt;
  const regMs =
    rawCreatedAt && typeof rawCreatedAt.toMillis === "function"
      ? (rawCreatedAt.toMillis() as number)
      : Date.now();

  const rawHistory = settingsData?.plumberWelcomeBonusHistory;
  if (Array.isArray(rawHistory) && rawHistory.length > 0) {
    const sorted = (rawHistory as WelcomeBonusHistoryEntry[])
      .filter((e) => typeof e?.changedAtMs === "number")
      .sort((a, b) => a.changedAtMs - b.changedAtMs);

    let activeEntry: WelcomeBonusHistoryEntry | null = null;
    for (const entry of sorted) {
      if (entry.changedAtMs <= regMs) {
        activeEntry = entry;
      } else {
        break;
      }
    }

    if (activeEntry) {
      const amount = Math.max(0, Math.round(Number(activeEntry.amountRupees ?? 100)));
      return {
        eligible: Boolean(activeEntry.enabled) && amount > 0,
        amountPaise: amount * 100,
      };
    }

    // Registered before the welcome bonus toggle was ever enabled
    if (userData.welcomeBonusEligible === true) {
      const amt = Math.max(
        0,
        Math.round(Number(userData.welcomeBonusAmountRupees ?? 100))
      );
      return { eligible: amt > 0, amountPaise: amt * 100 };
    }
    return { eligible: false, amountPaise: 0 };
  }

  // Fallback if no history array exists yet
  if (userData.welcomeBonusEligible === true) {
    const amt = Math.max(
      0,
      Math.round(Number(userData.welcomeBonusAmountRupees ?? 100))
    );
    return { eligible: amt > 0, amountPaise: amt * 100 };
  }
  const enabledNow = Boolean(settingsData?.plumberWelcomeBonusEnabled);
  const amountNow = Math.max(
    0,
    Math.round(Number(settingsData?.plumberWelcomeBonusRupees ?? 100))
  );
  return {
    eligible: enabledNow && amountNow > 0,
    amountPaise: amountNow * 100,
  };
}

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
      approvedRole?: "plumber" | "marketing_staff";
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

    const resolvedRole: "plumber" | "marketing_staff" =
      body.approvedRole === "marketing_staff" ||
      (!body.approvedRole && userData.role === "marketing_staff")
        ? "marketing_staff"
        : "plumber";
    const isMarketing = resolvedRole === "marketing_staff";

    const now = new Date();
    await userRef.set(
      {
        status,
        ...(status === "approved"
          ? {
              role: resolvedRole,
              approvedAt: admin.firestore.FieldValue.serverTimestamp(),
            }
          : {}),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    const shortCode = uid.slice(0, 6).toUpperCase();
    const memberId = isMarketing
      ? `WT-EMP-${shortCode}`
      : `WT-PLB-${shortCode}`;
    const cardPayload = {
      subjectUid: uid,
      cardType: isMarketing ? "employee_id" : "plumber_privilege",
      cardCode: memberId,
      fullName: String(
        userData.fullName || (isMarketing ? "WARBA Employee" : "WARBA Plumber")
      ),
      designation: isMarketing ? "Employee" : "Registered Plumber",
      department: isMarketing
        ? "WARBA TRADERS Staff"
        : "Authorized Trade Member (Not an Employee)",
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
    };

    await db
      .collection("publicStaffVerifications")
      .doc(memberId)
      .set(cardPayload, { merge: true });

    let welcomeBonusCreditedPaise = 0;

    if (status === "approved" && !isMarketing) {
      const settingsSnap = await db.collection("businessSettings").doc("main").get();
      const bonusCheck = resolvePlumberWelcomeBonusAtRegistration(
        userData,
        settingsSnap.exists ? settingsSnap.data() : undefined
      );

      if (bonusCheck.eligible && bonusCheck.amountPaise > 0) {
        const walletRef = db.collection("loyaltyWallets").doc(uid);
        await db.runTransaction(async (tx) => {
          const freshUser = await tx.get(userRef);
          if (freshUser.exists && freshUser.data()?.welcomeBonusCredited === true) {
            return;
          }
          const wSnap = await tx.get(walletRef);
          const w = wSnap.exists ? wSnap.data()! : {};
          const avail = Number(w.availablePaise ?? 0);
          const life = Number(w.lifetimePaise ?? 0);
          const pend = Number(w.pendingPaise ?? 0);
          const resv = Number(w.reservedPaise ?? 0);
          const redm = Number(w.redeemedPaise ?? 0);

          tx.set(
            walletRef,
            {
              userId: uid,
              availablePaise: avail + bonusCheck.amountPaise,
              lifetimePaise: life + bonusCheck.amountPaise,
              pendingPaise: pend,
              reservedPaise: resv,
              redeemedPaise: redm,
              updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            },
            { merge: true }
          );

          tx.set(
            userRef,
            {
              welcomeBonusCredited: true,
              welcomeBonusPaise: bonusCheck.amountPaise,
              welcomeBonusCreditedAt: admin.firestore.FieldValue.serverTimestamp(),
            },
            { merge: true }
          );

          tx.set(db.collection("loyaltyTransactions").doc(), {
            userId: uid,
            type: "welcome_bonus_credit",
            rewardPaise: bonusCheck.amountPaise,
            title: "New Plumber Welcome Bonus",
            subtitle: `Registration welcome bonus (${(bonusCheck.amountPaise / 100).toFixed(0)} loyalty points)`,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
          });

          tx.set(db.collection("auditLogs").doc(), {
            actorUid: caller.uid,
            event: "plumber_welcome_bonus_credited",
            targetReference: memberId,
            rewardPaise: bonusCheck.amountPaise,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
          });

          welcomeBonusCreditedPaise = bonusCheck.amountPaise;
        });
      }
    }

    if (status === "approved") {
      const bonusNote =
        welcomeBonusCreditedPaise > 0
          ? ` ₹${(welcomeBonusCreditedPaise / 100).toFixed(0)} (${(welcomeBonusCreditedPaise / 100).toFixed(0)} loyalty points) Welcome Bonus has been credited to your wallet!`
          : "";
      await db.collection("notifications").add({
        userId: uid,
        title: isMarketing
          ? "Account Approved · WARBA Employee"
          : welcomeBonusCreditedPaise > 0
            ? `Account Approved · ₹${(welcomeBonusCreditedPaise / 100).toFixed(0)} Welcome Bonus Credited!`
            : "Account Approved · Welcome to WARBA TRADERS!",
        body: isMarketing
          ? `Your WARBA TRADERS Employee account and ID Card (${memberId}) are now active.`
          : `Your Registered Plumber account and Privilege Card (${memberId}) are now active.${bonusNote} Upload purchase bills to earn 1% cash rewards.`,
        type: "account_approved",
        read: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    await db.collection("auditLogs").add({
      actorUid: caller.uid,
      event: `${resolvedRole}_status_${status}`,
      targetReference: memberId,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      ok: true,
      uid,
      status,
      role: resolvedRole,
      memberId,
      welcomeBonusCredited: welcomeBonusCreditedPaise > 0,
      welcomeBonusPaise: welcomeBonusCreditedPaise,
    });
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
