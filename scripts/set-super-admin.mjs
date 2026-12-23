/**
 * WARBA TRADERS — Super Admin Custom Claim Bootstrap Script
 * Usage: node scripts/set-super-admin.mjs admin@warbatraders.com
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const admin = require("firebase-admin");

function loadEnvLocal(envPath) {
  const raw = fs.readFileSync(envPath, "utf8");
  const env = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    env[key] = val.replace(/\\n/g, "\n");
  }
  return env;
}

const targetEmail = process.argv[2];
if (!targetEmail) {
  console.error("Usage: node scripts/set-super-admin.mjs <email>");
  process.exit(1);
}

const env = loadEnvLocal(path.resolve("apps/admin-web/.env.local"));
if (!env.FIREBASE_ADMIN_PROJECT_ID || !env.FIREBASE_ADMIN_CLIENT_EMAIL || !env.FIREBASE_ADMIN_PRIVATE_KEY) {
  console.error("Missing FIREBASE_ADMIN_* variables in apps/admin-web/.env.local");
  process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.cert({
    projectId: env.FIREBASE_ADMIN_PROJECT_ID,
    clientEmail: env.FIREBASE_ADMIN_CLIENT_EMAIL,
    privateKey: env.FIREBASE_ADMIN_PRIVATE_KEY,
  }),
});

const auth = admin.auth();
const db = admin.firestore();

async function main() {
  const user = await auth.getUserByEmail(targetEmail);
  await auth.setCustomUserClaims(user.uid, {
    admin: true,
    adminRole: "super_admin",
    role: "super_admin",
  });

  await db.collection("users").doc(user.uid).set(
    {
      uid: user.uid,
      email: targetEmail,
      fullName: user.displayName || "WARBA Super Admin",
      role: "super_admin",
      status: "approved",
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  await db.collection("businessSettings").doc("main").set(
    {
      storeName: "WARBA TRADERS",
      storeAddress: "Muttanchery Road, Pullaloor, Calicut",
      idCardAddress: "Muttanchery Road, Pullaloor, Calicut",
      gstin: "32AADFW7214K1Z5",
      primaryPhone: "+91 9746 22 33 11",
      landline: "0495 2966 291",
      idCardPhones: "8089983111 | 8714053111",
      email: "warbatraders@gmail.com",
      memberIdPrefix: "WT-PLB-",
      employeeIdPrefix: "WT-EMP-",
      rewardRateBps: 100,
      rewardBasis: "post_discount_bill_amount",
      estimateManualVerificationRequired: true,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  console.log(`SUCCESS: Granted { adminRole: "super_admin" } to ${targetEmail} (uid: ${user.uid})`);
  console.log("SUCCESS: Initialized /users/{uid} and /businessSettings/main in live Firestore.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Bootstrap error:", err.message || err);
  process.exit(1);
});
