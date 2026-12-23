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

const notifSnap = await db.collection("notifications").get();
const existingKeys = new Set(
  notifSnap.docs.map((d) => `${d.data().userId}::${d.data().title}`)
);
console.log(`Existing notifications: ${notifSnap.size}`);

let created = 0;

// Backfill approved/rejected purchaseInvoices
const invSnap = await db.collection("purchaseInvoices").get();
console.log(`Purchase invoices found: ${invSnap.size}`);
for (const doc of invSnap.docs) {
  const d = doc.data();
  const userId = String(d.userId || "");
  if (!userId) continue;
  const billNo = String(d.billNumber || doc.id);
  if (d.status === "rejected") {
    const title = `Purchase Bill Rejected · #${billNo}`;
    const key = `${userId}::${title}`;
    if (!existingKeys.has(key)) {
      const reason = d.rejectionReason || "Rejected by Super Admin";
      await db.collection("notifications").add({
        userId,
        title,
        body: `Your ESTIMATE #${billNo} was rejected by WARBA TRADERS. Reason: ${reason}.`,
        type: "bill_rejected",
        read: false,
        createdAt: d.verifiedAt || admin.firestore.FieldValue.serverTimestamp(),
      });
      existingKeys.add(key);
      created++;
    }
  } else if (d.status === "approved") {
    const reward = ((Number(d.rewardPaise || 0)) / 100).toFixed(2);
    const title = `Reward Credited · ₹${reward}`;
    const key = `${userId}::${title}`;
    if (!existingKeys.has(key)) {
      await db.collection("notifications").add({
        userId,
        title,
        body: `Your ESTIMATE #${billNo} was verified! ₹${reward} (1% reward) has been credited to your loyalty wallet.`,
        type: "bill_approved",
        read: false,
        createdAt: d.verifiedAt || admin.firestore.FieldValue.serverTimestamp(),
      });
      existingKeys.add(key);
      created++;
    }
  }
}

// Backfill approved plumbers welcome notification
const usersSnap = await db.collection("users").get();
for (const doc of usersSnap.docs) {
  const d = doc.data();
  if (d.role === "super_admin" || d.status !== "approved") continue;
  const memberId = `WT-PLB-${doc.id.slice(0, 6).toUpperCase()}`;
  const title = "Account Approved · Welcome to WARBA TRADERS!";
  const key = `${doc.id}::${title}`;
  if (!existingKeys.has(key)) {
    await db.collection("notifications").add({
      userId: doc.id,
      title,
      body: `Your Registered Plumber account and Privilege Card (${memberId}) are now active. Upload purchase bills to earn 1% cash rewards.`,
      type: "account_approved",
      read: false,
      createdAt: d.approvedAt || admin.firestore.FieldValue.serverTimestamp(),
    });
    existingKeys.add(key);
    created++;
  }
}

console.log(`Backfilled ${created} missing notifications in live Firestore.`);
