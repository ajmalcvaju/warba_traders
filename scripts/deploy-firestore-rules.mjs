/**
 * WARBA TRADERS — Deploy Firestore Security Rules via official Firebase Admin SDK
 * Usage: node --use-system-ca scripts/deploy-firestore-rules.mjs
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

async function main() {
  const rulesPath = path.resolve("firebase/firestore.rules");
  const source = fs.readFileSync(rulesPath, "utf8");
  const ruleset = await admin.securityRules().releaseFirestoreRulesetFromSource(source);
  console.log(`SUCCESS: Deployed firebase/firestore.rules to ${env.FIREBASE_ADMIN_PROJECT_ID}`);
  console.log(`Ruleset: ${ruleset.name} (created ${ruleset.createTime})`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Rules deployment failed:", err.message || err);
  process.exit(1);
});
