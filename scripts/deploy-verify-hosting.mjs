/**
 * WARBA TRADERS — Zero-CLI Firebase Hosting Deployment Script
 * Deploys firebase/hosting/index.html to https://warba-traders.web.app
 * with SPA rewrites (/verify/** -> /index.html) using the authorized Service Account
 * and updates Firestore businessSettings/main + homeConfig/publicSettings verifyBaseUrl.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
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

const projectId = env.FIREBASE_ADMIN_PROJECT_ID;
const credential = admin.credential.cert({
  projectId,
  clientEmail: env.FIREBASE_ADMIN_CLIENT_EMAIL,
  privateKey: env.FIREBASE_ADMIN_PRIVATE_KEY.replace(/\\n/g, "\n"),
});

admin.initializeApp({ credential });
const { access_token: token } = await credential.getAccessToken();

const siteId = projectId; // default site: warba-traders -> https://warba-traders.web.app
const apiBase = `https://firebasehosting.googleapis.com/v1beta1/sites/${siteId}`;
const authHeaders = {
  Authorization: `Bearer ${token}`,
  "Content-Type": "application/json",
};

// 1. Create Hosting Version with /verify/** rewrite
console.log(`1. Creating Firebase Hosting version for ${siteId}...`);
const createRes = await fetch(`${apiBase}/versions`, {
  method: "POST",
  headers: authHeaders,
  body: JSON.stringify({
    config: {
      headers: [
        {
          glob: "**",
          headers: {
            "Cache-Control": "no-cache",
            "X-Robots-Tag": "noindex, nofollow",
          },
        },
      ],
      rewrites: [
        { glob: "/verify/**", path: "/index.html" },
        { glob: "**", path: "/index.html" },
      ],
    },
  }),
});
if (!createRes.ok) {
  throw new Error(`Failed to create version (${createRes.status}): ${await createRes.text()}`);
}
const version = await createRes.json();
const versionName = version.name; // sites/{site}/versions/{id}
console.log(`   Created version: ${versionName}`);

// 2. Gzip & hash index.html
const htmlBuf = fs.readFileSync(path.resolve("firebase/hosting/index.html"));
const gzBuf = zlib.gzipSync(htmlBuf);
const sha256 = crypto.createHash("sha256").update(gzBuf).digest("hex");

// 3. Populate files
console.log("2. Populating /index.html...");
const popRes = await fetch(
  `https://firebasehosting.googleapis.com/v1beta1/${versionName}:populateFiles`,
  {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      files: {
        "/index.html": sha256,
      },
    }),
  }
);
if (!popRes.ok) {
  throw new Error(`populateFiles failed (${popRes.status}): ${await popRes.text()}`);
}
const popData = await popRes.json();

// 4. Upload gzipped file if required
if (popData.uploadRequiredHashes?.includes(sha256)) {
  console.log("3. Uploading gzipped /index.html...");
  const uploadRes = await fetch(`${popData.uploadUrl}/${sha256}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/octet-stream",
    },
    body: gzBuf,
  });
  if (!uploadRes.ok) {
    throw new Error(`Upload failed (${uploadRes.status}): ${await uploadRes.text()}`);
  }
}

// 5. Finalize version
console.log("4. Finalizing version...");
const finRes = await fetch(
  `https://firebasehosting.googleapis.com/v1beta1/${versionName}?update_mask=status`,
  {
    method: "PATCH",
    headers: authHeaders,
    body: JSON.stringify({ status: "FINALIZED" }),
  }
);
if (!finRes.ok) {
  throw new Error(`Finalize failed (${finRes.status}): ${await finRes.text()}`);
}

// 6. Release to live site
console.log("5. Releasing to https://warba-traders.web.app...");
const relRes = await fetch(
  `${apiBase}/releases?versionName=${encodeURIComponent(versionName)}`,
  {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({ message: "Deploy WARBA TRADERS live public QR verification page" }),
  }
);
if (!relRes.ok) {
  throw new Error(`Release failed (${relRes.status}): ${await relRes.text()}`);
}

// 7. Update live Firestore verifyBaseUrl so Mobile + Admin QR codes immediately use https://warba-traders.web.app
const liveUrl = `https://${siteId}.web.app`;
const db = admin.firestore();
await db.collection("businessSettings").doc("main").set(
  { verifyBaseUrl: liveUrl, updatedAt: admin.firestore.FieldValue.serverTimestamp() },
  { merge: true }
);
await db.collection("homeConfig").doc("publicSettings").set(
  { verifyBaseUrl: liveUrl, updatedAt: admin.firestore.FieldValue.serverTimestamp() },
  { merge: true }
);

console.log(`SUCCESS! Live QR verification deployed at: ${liveUrl}/verify/WT-PLB-NGMLQE`);
console.log(`Updated Firestore /businessSettings/main & /homeConfig/publicSettings -> verifyBaseUrl = ${liveUrl}`);
