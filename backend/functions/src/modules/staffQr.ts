import * as admin from "firebase-admin";
import * as crypto from "node:crypto";
import { onCall, onRequest, HttpsError } from "firebase-functions/v2/https";
import { z } from "zod";

const IssueCardSchema = z.object({
  cardType: z.enum(["plumber_privilege", "employee_id"]),
  subjectId: z.string().min(2),
  fullName: z.string().min(2).max(120),
  designation: z.string().min(2).max(80),
  department: z.string().max(80).optional(),
  dateOfBirth: z.string(),
  bloodGroup: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]),
  issuedOn: z.string(),
  validTill: z.string(),
  publicPhotoUrl: z.string().optional(),
});

const RevokeCardSchema = z.object({
  token: z.string().min(16),
  reason: z.string().max(240).optional(),
});

/**
 * Atomically generates a sequential unique identifier (WT-PLB-000001 or WT-EMP-000001),
 * a 256-bit cryptographically random verification token, and writes a privacy-filtered
 * public verification projection that NEVER exposes DOB, blood group, mobile, or address.
 */
export const issueEmployeeQrCard = onCall(async (request) => {
  const caller = request.auth;
  if (!caller || caller.token.adminRole !== "super_admin") {
    throw new HttpsError("permission-denied", "Super Admin access required.");
  }

  const parsed = IssueCardSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError("invalid-argument", "Invalid digital card payload.");
  }

  const input = parsed.data;
  const db = admin.firestore();
  const counterRef = db.collection("systemCounters").doc("cardSequences");
  const settingsRef = db.collection("businessSettings").doc("default");
  const token = crypto.randomBytes(32).toString("base64url");

  const issuedCode = await db.runTransaction(async (tx) => {
    const [counterSnap, settingsSnap] = await Promise.all([
      tx.get(counterRef),
      tx.get(settingsRef),
    ]);

    const settings = settingsSnap.data() ?? {};
    const prefix =
      input.cardType === "plumber_privilege"
        ? String(settings.memberIdPrefix ?? "WT-PLB-")
        : String(settings.employeeIdPrefix ?? "WT-EMP-");

    const seqField =
      input.cardType === "plumber_privilege" ? "plumberSeq" : "employeeSeq";
    const nextSeq = Number(counterSnap.data()?.[seqField] ?? 0) + 1;
    const code = `${prefix}${String(nextSeq).padStart(6, "0")}`;

    tx.set(
      counterRef,
      {
        [seqField]: nextSeq,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    // Full private card record (admin-only / owner-read)
    tx.set(db.collection("digitalCards").doc(token), {
      token,
      cardCode: code,
      cardType: input.cardType,
      subjectId: input.subjectId,
      fullName: input.fullName,
      designation: input.designation,
      department: input.department ?? "",
      dateOfBirth: input.dateOfBirth,
      bloodGroup: input.bloodGroup,
      issuedOn: input.issuedOn,
      validTill: input.validTill,
      publicPhotoUrl: input.publicPhotoUrl ?? "",
      status: "active",
      scanCount: 0,
      issuedBy: caller.uid,
      issuedAt: admin.firestore.FieldValue.serverTimestamp(),
      schemaVersion: 2,
    });

    // Public verification projection — strictly omits DOB, blood group, mobile & address
    tx.set(db.collection("publicStaffVerifications").doc(token), {
      token,
      cardCode: code,
      cardType: input.cardType,
      fullName: input.fullName,
      designation: input.designation,
      department: input.department ?? "",
      branch: String(settings.idCardAddress ?? "Muttanchery Road, Pullaloor, Calicut"),
      photoUrl: input.publicPhotoUrl ?? "",
      status: "active",
      validUntil: input.validTill,
      issuedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    tx.set(db.collection("auditLogs").doc(), {
      actorUid: caller.uid,
      event:
        input.cardType === "plumber_privilege"
          ? "privilege_card_issued"
          : "employee_id_issued",
      targetReference: code,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return code;
  });

  return { ok: true, token, cardCode: issuedCode, cardType: input.cardType };
});

export const revokeEmployeeQrCard = onCall(async (request) => {
  const caller = request.auth;
  if (!caller || caller.token.adminRole !== "super_admin") {
    throw new HttpsError("permission-denied", "Super Admin access required.");
  }

  const parsed = RevokeCardSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError("invalid-argument", "Invalid revocation payload.");
  }

  const { token, reason } = parsed.data;
  const db = admin.firestore();
  const batch = db.batch();
  batch.set(
    db.collection("publicStaffVerifications").doc(token),
    { status: "revoked", revokedAt: admin.firestore.FieldValue.serverTimestamp() },
    { merge: true }
  );
  batch.set(
    db.collection("digitalCards").doc(token),
    {
      status: "revoked",
      revokeReason: reason ?? "Revoked by Super Admin",
      revokedBy: caller.uid,
      revokedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
  await batch.commit();

  return { ok: true, token, status: "revoked" };
});

/**
 * Public unauthenticated HTTP endpoint for scanning any WARBA TRADERS QR card
 * (Plumber Privilege Card or Employee ID Card). Exposes ONLY approved public fields.
 */
export const verifyEmployeeQrPublic = onRequest({ cors: true }, async (req, res) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  const token = String(req.query.token ?? "").trim();
  if (!token || token.length < 8) {
    res.status(400).json({ valid: false, state: "invalid_token" });
    return;
  }

  const db = admin.firestore();
  const snap = await db.collection("publicStaffVerifications").doc(token).get();
  if (!snap.exists) {
    res.status(404).json({ valid: false, state: "not_found" });
    return;
  }

  const data = snap.data()!;
  const isExpired = data.validUntil ? new Date(String(data.validUntil)) < new Date() : false;
  const state =
    data.status === "revoked"
      ? "revoked"
      : data.status === "inactive"
        ? "inactive"
        : isExpired
          ? "expired"
          : "verified";

  res.status(200).json({
    valid: state === "verified",
    state,
    cardType: data.cardType ?? "employee_id",
    cardCode: data.cardCode ?? data.employeeCode,
    fullName: state === "verified" ? data.fullName : undefined,
    designation: state === "verified" ? data.designation : undefined,
    department: state === "verified" ? data.department : undefined,
    branch: data.branch ?? "Muttanchery Road, Pullaloor, Calicut",
    validUntil: data.validUntil,
  });
});
