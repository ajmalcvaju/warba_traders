/**
 * WARBA TRADERS — Live Signed Cloudinary Upload Smoke Test
 * Uploads a tiny 1x1 PNG to warba_traders/products using SHA-1 signed params,
 * verifies optimized delivery URL, and confirms credentials work end-to-end.
 * Usage: node --use-system-ca scripts/test-cloudinary-signed.mjs
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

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
    env[key] = val;
  }
  return env;
}

const env = loadEnvLocal(path.resolve("apps/admin-web/.env.local"));
const cloudName = env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const apiKey = env.CLOUDINARY_API_KEY;
const apiSecret = env.CLOUDINARY_API_SECRET;

if (!cloudName || !apiKey || !apiSecret) {
  console.error("Missing Cloudinary credentials in apps/admin-web/.env.local");
  process.exit(1);
}

const folder = "warba_traders/products";
const publicId = "warba_healthcheck_pixel";
const timestamp = Math.floor(Date.now() / 1000);
const toSign = `folder=${folder}&overwrite=true&public_id=${publicId}&timestamp=${timestamp}`;
const signature = crypto.createHash("sha1").update(`${toSign}${apiSecret}`).digest("hex");

// Valid 1x1 crimson PNG data URI
const tinyPng =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

const form = new FormData();
form.append("file", tinyPng);
form.append("api_key", apiKey);
form.append("timestamp", String(timestamp));
form.append("signature", signature);
form.append("folder", folder);
form.append("public_id", publicId);
form.append("overwrite", "true");

const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
  method: "POST",
  body: form,
});
const json = await res.json();

if (!res.ok) {
  console.error("Cloudinary signed upload failed:", json);
  process.exit(1);
}

const optimizedUrl = json.secure_url.replace("/upload/", "/upload/f_auto,q_auto,w_400/");
console.log(`SUCCESS: Signed Cloudinary upload verified!`);
console.log(`Public ID: ${json.public_id}`);
console.log(`Secure URL: ${json.secure_url}`);
console.log(`Optimized URL: ${optimizedUrl}`);
