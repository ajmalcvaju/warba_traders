import admin from "firebase-admin";
import { NextResponse } from "next/server";
import {
  getAdminAuth,
  getAdminFirestore,
  requireSuperAdmin,
} from "@/lib/firebase-admin";

function normalizeMobile(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

/**
 * POST /api/admin/users/manage
 * Allows Super Admin to create a new plumber (Firebase Auth + Firestore)
 * or edit an existing plumber's profile, status, mobile, or reset their password.
 */
export async function POST(req: Request) {
  try {
    const caller = await requireSuperAdmin(req);
    const body = (await req.json()) as {
      action: "create" | "update";
      uid?: string;
      fullName: string;
      mobile: string;
      password?: string;
      status?: "approved" | "pending" | "suspended" | "rejected";
      street?: string;
      city?: string;
      district?: string;
      pincode?: string;
      experience?: string;
      photoUrl?: string;
      dateOfBirth?: string;
      bloodGroup?: string;
    };

    const fullName = String(body.fullName || "").trim();
    const normalizedDigits = normalizeMobile(String(body.mobile || ""));
    if (fullName.length < 2 || normalizedDigits.length < 10) {
      return NextResponse.json(
        { error: "Valid full name and 10-digit mobile number are required." },
        { status: 400 }
      );
    }

    const syntheticEmail = `${normalizedDigits}@mobile.warbatraders.in`;
    const formattedMobile = `+${normalizedDigits}`;
    const auth = getAdminAuth();
    const db = getAdminFirestore();

    if (body.action === "create") {
      const password = String(body.password || "");
      if (password.length < 6) {
        return NextResponse.json(
          { error: "Password must be at least 6 characters." },
          { status: 400 }
        );
      }

      const created = await auth.createUser({
        email: syntheticEmail,
        password,
        displayName: fullName,
      });

      const status = body.status || "approved";
      const settingsSnap = await db.collection("businessSettings").doc("main").get();
      const settingsData = settingsSnap.exists ? settingsSnap.data() : undefined;
      const welcomeEnabled = Boolean(settingsData?.plumberWelcomeBonusEnabled);
      const welcomeRupees = Math.max(
        0,
        Math.round(Number(settingsData?.plumberWelcomeBonusRupees ?? 100))
      );
      const welcomePaise = welcomeEnabled && welcomeRupees > 0 ? welcomeRupees * 100 : 0;
      const creditWelcomeNow = status === "approved" && welcomePaise > 0;

      const profile = {
        uid: created.uid,
        fullName,
        mobile: formattedMobile,
        role: "plumber",
        status,
        welcomeBonusEligible: welcomeEnabled,
        welcomeBonusAmountRupees: welcomeRupees,
        ...(creditWelcomeNow
          ? {
              welcomeBonusCredited: true,
              welcomeBonusPaise: welcomePaise,
              welcomeBonusCreditedAt: admin.firestore.FieldValue.serverTimestamp(),
            }
          : {}),
        address: {
          street: String(body.street || "").trim(),
          city: String(body.city || "Calicut").trim(),
          district: String(body.district || "Kozhikode").trim(),
          pincode: String(body.pincode || "").trim(),
        },
        experience: String(body.experience || "").trim(),
        photoUrl: String(body.photoUrl || "").trim(),
        dateOfBirth: String(body.dateOfBirth || "").trim(),
        bloodGroup: String(body.bloodGroup || "").trim(),
        ...(status === "approved"
          ? { approvedAt: admin.firestore.FieldValue.serverTimestamp() }
          : {}),
        createdBy: caller.uid,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      await db.collection("users").doc(created.uid).set(profile);
      const memberId = `WT-PLB-${created.uid.slice(0, 6).toUpperCase()}`;

      if (creditWelcomeNow) {
        await db.collection("loyaltyWallets").doc(created.uid).set(
          {
            userId: created.uid,
            availablePaise: welcomePaise,
            lifetimePaise: welcomePaise,
            pendingPaise: 0,
            reservedPaise: 0,
            redeemedPaise: 0,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
        await db.collection("loyaltyTransactions").add({
          userId: created.uid,
          type: "welcome_bonus_credit",
          rewardPaise: welcomePaise,
          title: "New Plumber Welcome Bonus",
          subtitle: `Registration welcome bonus (${welcomeRupees} loyalty points)`,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        await db.collection("notifications").add({
          userId: created.uid,
          title: `Welcome to WARBA TRADERS · ₹${welcomeRupees} Bonus Credited!`,
          body: `Your Registered Plumber account (${memberId}) is active and ₹${welcomeRupees} (${welcomeRupees} loyalty points) Welcome Bonus has been credited to your wallet.`,
          type: "account_approved",
          read: false,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
      const now = new Date();
      const valid10 = new Date(now.getFullYear() + 10, now.getMonth(), now.getDate())
        .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
      await db.collection("publicStaffVerifications").doc(memberId).set({
        cardType: "plumber_privilege",
        cardCode: memberId,
        fullName,
        designation: "Registered Plumber",
        department: "Authorized Trade Member (Not an Employee)",
        branch: "Muttanchery Road, Pullaloor, Calicut",
        validUntil: valid10,
        status: status === "approved" ? "active" : "revoked",
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      await db.collection("auditLogs").add({
        actorUid: caller.uid,
        event: "plumber_registered_by_admin",
        targetReference: formattedMobile,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      return NextResponse.json({ ok: true, uid: created.uid, mobile: formattedMobile });
    }

    // Update existing plumber
    const uid = String(body.uid || "").trim();
    if (!uid) {
      return NextResponse.json({ error: "Missing uid for update." }, { status: 400 });
    }

    const authUpdate: admin.auth.UpdateRequest = {
      displayName: fullName,
      email: syntheticEmail,
    };
    if (body.password && body.password.trim().length >= 6) {
      authUpdate.password = body.password.trim();
    }
    await auth.updateUser(uid, authUpdate);

    await db.collection("users").doc(uid).set(
      {
        fullName,
        mobile: formattedMobile,
        status: body.status || "approved",
        address: {
          street: String(body.street || "").trim(),
          city: String(body.city || "").trim(),
          district: String(body.district || "Kozhikode").trim(),
          pincode: String(body.pincode || "").trim(),
        },
        experience: String(body.experience || "").trim(),
        ...(body.photoUrl !== undefined
          ? { photoUrl: String(body.photoUrl || "").trim() }
          : {}),
        ...(body.dateOfBirth !== undefined
          ? { dateOfBirth: String(body.dateOfBirth || "").trim() }
          : {}),
        ...(body.bloodGroup !== undefined
          ? { bloodGroup: String(body.bloodGroup || "").trim() }
          : {}),
        ...(body.status === "approved"
          ? { approvedAt: admin.firestore.FieldValue.serverTimestamp() }
          : {}),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    const memberId = `WT-PLB-${uid.slice(0, 6).toUpperCase()}`;
    const now = new Date();
    const valid10 = new Date(now.getFullYear() + 10, now.getMonth(), now.getDate())
      .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    await db
      .collection("publicStaffVerifications")
      .doc(memberId)
      .set(
        {
          cardType: "plumber_privilege",
          cardCode: memberId,
          fullName,
          designation: "Registered Plumber",
          department: "Authorized Trade Member (Not an Employee)",
          branch: "Muttanchery Road, Pullaloor, Calicut",
          validUntil: valid10,
          status: (body.status || "approved") === "approved" ? "active" : "revoked",
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

    await db.collection("auditLogs").add({
      actorUid: caller.uid,
      event: body.password?.trim()
        ? "plumber_updated_and_password_reset"
        : "plumber_updated_by_admin",
      targetReference: formattedMobile,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ ok: true, uid, mobile: formattedMobile });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to save plumber.";
    const status = msg.startsWith("Unauthorized")
      ? 401
      : msg.startsWith("Forbidden")
        ? 403
        : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
