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
const snap = await db.collection("products").get();
const seen = new Set();
let deleted = 0;

for (const doc of snap.docs) {
  const d = doc.data();
  const key = `${String(d.sku || "").trim().toLowerCase()}::${String(d.name || "").trim().toLowerCase()}`;
  if (seen.has(key)) {
    await doc.ref.delete();
    deleted++;
  } else {
    seen.add(key);
  }
}

console.log(`Scanned ${snap.size} products. Kept ${seen.size} unique, deleted ${deleted} duplicates.`);
