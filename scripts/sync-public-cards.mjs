import fs from "node:fs";
import path from "node:path";
import admin from "firebase-admin";

const envText = fs.readFileSync(
  path.resolve("apps/admin-web/.env.local"),
  "utf8"
);
const env = {};
for (const line of envText.split(/\r?\n/)) {
  const idx = line.indexOf("=");
  if (idx > 0 && !line.trim().startsWith("#")) {
    const k = line.slice(0, idx).trim();
    let v = line.slice(idx + 1).trim();
    if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
    env[k] = v;
  }
}

admin.initializeApp({
  credential: admin.credential.cert({
    projectId: env.FIREBASE_ADMIN_PROJECT_ID,
    clientEmail: env.FIREBASE_ADMIN_CLIENT_EMAIL,
    privateKey: env.FIREBASE_ADMIN_PRIVATE_KEY.replace(/\\n/g, "\n"),
  }),
});

const db = admin.firestore();
const usersSnap = await db.collection("users").get();
let synced = 0;

for (const doc of usersSnap.docs) {
  const d = doc.data();
  if (d.role === "super_admin") continue;
  const memberId = `WT-PLB-${doc.id.slice(0, 6).toUpperCase()}`;
  const baseDate = d.approvedAt?.toDate ? d.approvedAt.toDate() : new Date();
  const issuedOn = baseDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const valid10 = new Date(
    baseDate.getFullYear() + 10,
    baseDate.getMonth(),
    baseDate.getDate()
  ).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  await db
    .collection("publicStaffVerifications")
    .doc(memberId)
    .set(
      {
        token: memberId,
        subjectUid: doc.id,
        cardType: "plumber_privilege",
        cardCode: memberId,
        fullName: String(d.fullName || "WARBA Plumber"),
        designation: "Registered Plumber",
        department: "Authorized Trade Member (Not an Employee)",
        branch: "Muttanchery Road, Pullaloor, Calicut",
        photoUrl: String(d.photoUrl || ""),
        issuedOn,
        validUntil: valid10,
        status: d.status === "approved" ? "active" : "revoked",
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  console.log(`Synced public QR card: ${memberId} (${d.fullName}) -> ${d.status === "approved" ? "active" : "revoked"}`);
  synced++;
}

console.log(`Total synced public QR verification cards: ${synced}`);
