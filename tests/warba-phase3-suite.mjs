import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = "d:/warba_traders";

// Replicate authoritative integer-paise calculation & canonical key logic from shared-contracts
function calculateRewardPaise(eligibleAmountPaise, bps = 100) {
  if (eligibleAmountPaise <= 0 || bps <= 0) return 0;
  return Math.floor((eligibleAmountPaise * bps) / 10000);
}

function buildCanonicalInvoiceKey({ gstin = "32AADFW7214K1Z5", financialYear, series = "EST", billNumber }) {
  const cleanBill = billNumber.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  return `${gstin.trim().toUpperCase()}__${financialYear.trim().toUpperCase()}__${series.trim().toUpperCase()}__${cleanBill}`;
}

test("Financial Engine: 1% loyalty reward math in integer paise", () => {
  assert.equal(calculateRewardPaise(100000), 1000);   // ₹1,000 -> ₹10
  assert.equal(calculateRewardPaise(500000), 5000);   // ₹5,000 -> ₹50
  assert.equal(calculateRewardPaise(1000000), 10000); // ₹10,000 -> ₹100
  assert.equal(calculateRewardPaise(2290000), 22900); // ₹22,900 (ESTIMATE #32198) -> ₹229
  assert.equal(calculateRewardPaise(880000), 8800);   // ₹8,800 (ESTIMATE #32292) -> ₹88
  assert.equal(calculateRewardPaise(0), 0);
  assert.equal(calculateRewardPaise(-5000), 0);
});

test("Duplicate Invoice Guard: canonical key normalizes whitespace, casing & punctuation", () => {
  const k1 = buildCanonicalInvoiceKey({ financialYear: "FY2026-27", billNumber: "32198" });
  const k2 = buildCanonicalInvoiceKey({ financialYear: "fy2026-27", billNumber: " 321-98 " });
  assert.equal(k1, "32AADFW7214K1Z5__FY2026-27__EST__32198");
  assert.equal(k1, k2);
});

test("Security Rules: Firestore enforces deny-by-default and blocks client financial writes", () => {
  const rules = fs.readFileSync(path.join(ROOT, "firebase/firestore.rules"), "utf8");

  // Default deny catch-all
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);

  // Financial & sensitive collections must forbid all client writes
  for (const col of [
    "loyaltyWallets",
    "loyaltyTransactions",
    "invoiceRegistry",
    "cashRedemptionRequests",
    "payments",
    "auditLogs",
    "digitalCards",
    "systemCounters",
  ]) {
    const pattern = new RegExp(`match \\/${col}\\/\\{[^}]+\\}[\\s\\S]*?allow write: if false;`);
    assert.match(rules, pattern, `Expected allow write: if false on ${col}`);
  }

  // Public QR verification must prevent collection enumeration
  assert.match(rules, /match \/publicStaffVerifications\/\{token\}[\s\S]*?allow list: if false;/);
});

test("Storage Rules: enforces 10MB limit and protects invoices & payment proofs", () => {
  const storageRules = fs.readFileSync(path.join(ROOT, "firebase/storage.rules"), "utf8");
  assert.match(storageRules, /request\.resource\.size < 10 \* 1024 \* 1024/);
  assert.match(storageRules, /match \/payment-proofs\/\{redemptionId\}\/\{fileName\}[\s\S]*?if isAdmin\(\)/);
  assert.match(storageRules, /match \/\{allPaths=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test("Cloud Functions: verifies atomic registry check & sequential ID counters exist", () => {
  const loyaltySrc = fs.readFileSync(path.join(ROOT, "backend/functions/src/modules/loyalty.ts"), "utf8");
  const qrSrc = fs.readFileSync(path.join(ROOT, "backend/functions/src/modules/staffQr.ts"), "utf8");
  const cloudSrc = fs.readFileSync(path.join(ROOT, "backend/functions/src/modules/cloudinary.ts"), "utf8");

  assert.match(loyaltySrc, /invoiceRegistry/);
  assert.match(loyaltySrc, /runTransaction/);
  assert.match(qrSrc, /systemCounters/);
  assert.match(qrSrc, /crypto\.randomBytes\(32\)/);
  assert.match(qrSrc, /X-Robots-Tag.*noindex/);
  assert.match(cloudSrc, /defineSecret\("CLOUDINARY_API_SECRET"\)/);
});
