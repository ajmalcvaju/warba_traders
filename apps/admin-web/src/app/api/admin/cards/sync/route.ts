import admin from "firebase-admin";
import { NextResponse } from "next/server";
import { getAdminFirestore, requireSuperAdmin } from "@/lib/firebase-admin";

/**
 * POST /api/admin/cards/sync
 * Syncs a Plumber Privilege Card or Employee ID Card to /publicStaffVerifications/{token}
 * (strictly omitting private PII: DOB, blood group, mobile, address)
 * AND optionally updates the source /users/{uid} or /employees/{id} record.
 */
export async function POST(req: Request) {
  try {
    const caller = await requireSuperAdmin(req);
    const body = (await req.json()) as {
      token: string;
      cardType: "plumber_privilege" | "employee_id";
      cardCode: string;
      fullName: string;
      designation: string;
      department?: string;
      branchAddress?: string;
      validTill: string;
      status: "active" | "expired" | "revoked" | "awaiting_issuance";
      photoUrl?: string;
      dateOfBirth?: string;
      bloodGroup?: string;
      sourceUid?: string;
      sourceEmployeeId?: string;
    };

    const token = String(body.token || "").trim();
    if (!token) {
      return NextResponse.json({ error: "Missing card token." }, { status: 400 });
    }

    const db = getAdminFirestore();

    await db
      .collection("publicStaffVerifications")
      .doc(token)
      .set(
        {
          token,
          cardCode: String(body.cardCode || token),
          cardType: body.cardType || "plumber_privilege",
          fullName: String(body.fullName || "WARBA Member"),
          designation: String(body.designation || "Registered Plumber"),
          department:
            body.department ||
            (body.cardType === "plumber_privilege"
              ? "Authorized Trade Member (Not an Employee)"
              : "Operations"),
          branch: body.branchAddress || "Muttanchery Road, Pullaloor, Calicut",
          photoUrl: body.photoUrl ?? "",
          status: body.status || "active",
          validUntil: body.validTill || "",
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

    if (body.sourceUid) {
      await db
        .collection("users")
        .doc(body.sourceUid)
        .set(
          {
            fullName: String(body.fullName || "").trim(),
            ...(body.dateOfBirth !== undefined
              ? { dateOfBirth: String(body.dateOfBirth).trim() }
              : {}),
            ...(body.bloodGroup !== undefined
              ? { bloodGroup: String(body.bloodGroup).trim() }
              : {}),
            ...(body.photoUrl !== undefined ? { photoUrl: body.photoUrl } : {}),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
    }

    if (body.sourceEmployeeId) {
      await db
        .collection("employees")
        .doc(body.sourceEmployeeId)
        .set(
          {
            fullName: String(body.fullName || "").trim(),
            designation: String(body.designation || "").trim(),
            ...(body.bloodGroup !== undefined
              ? { bloodGroup: String(body.bloodGroup).trim() }
              : {}),
            ...(body.photoUrl !== undefined ? { photoUrl: body.photoUrl } : {}),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
    }

    await db.collection("auditLogs").add({
      actorUid: caller.uid,
      event: "digital_card_synced",
      targetReference: token,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ ok: true, token });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to sync card.";
    const code = msg.startsWith("Unauthorized")
      ? 401
      : msg.startsWith("Forbidden")
        ? 403
        : 400;
    return NextResponse.json({ error: msg }, { status: code });
  }
}
