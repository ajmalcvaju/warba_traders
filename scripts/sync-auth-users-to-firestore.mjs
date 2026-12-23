/**
 * WARBA TRADERS — Diagnostic & Backfill Script
 * Syncs any Firebase Auth mobile-registered plumber whose /users/{uid} Firestore doc
 * was blocked by the earlier Phase 3 rule, so they appear immediately in Admin Panel.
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

const env = loadEnvLocal(path.resolve("apps/admin-web/.env.local"));
admin.initializeApp({
  credential: admin.credential.cert({
    projectId: env.FIREBASE_ADMIN_PROJECT_ID,
    clientEmail: env.FIREBASE_ADMIN_CLIENT_EMAIL,
    privateKey: env.FIREBASE_ADMIN_PRIVATE_KEY,
  }),
});

const auth = admin.auth();
const db = admin.firestore();

const list = await auth.listUsers(100);
console.log(`Total Firebase Auth users: ${list.users.length}`);

let backfilled = 0;
for (const u of list.users) {
  const email = u.email || "";
  const isSuperAdmin = u.customClaims?.adminRole === "super_admin";
  const docRef = db.collection("users").doc(u.uid);
  const snap = await docRef.get();
  console.log(
    `- uid=${u.uid} | email=${email} | name=${u.displayName || "(none)"} | superAdmin=${isSuperAdmin} | firestoreDoc=${snap.exists}`
  );

  if (!isSuperAdmin && !snap.exists && email.endsWith("@mobile.warbatraders.in")) {
    const digits = email.split("@")[0];
    await docRef.set({
      uid: u.uid,
      fullName: u.displayName || "Registered Plumber",
      mobile: `+${digits}`,
      role: "plumber",
      status: "pending",
      address: {
        street: "",
        city: "Calicut",
        district: "Kozhikode",
        pincode: "",
      },
      experience: "",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    backfilled++;
    console.log(`  -> BACKFILLED /users/${u.uid} (+${digits}) as pending plumber!`);
  }
}

console.log(`Done. Backfilled ${backfilled} plumber(s).`);
process.exit(0);
