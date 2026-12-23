# WARBA TRADERS — Invoice Validation & Duplicate Prevention

## 1. Zero-Trust OCR Boundary
All OCR fields extracted on mobile are treated as **untrusted hints**. Invoices are NEVER auto-approved on OCR match. When no POS/Tally Excel/CSV record has been imported, the Admin Verification Workspace explicitly displays:
> **"Original billing record unavailable — manual verification required."**

## 2. Canonical Duplicate Invoice Registry
To defeat duplicate claims across different users, filenames, crops, rotations, or recompressions, every verified bill is locked atomically in Firestore `invoiceRegistry/{canonicalKey}`:
```text
<GSTIN>__<FY>__<SERIES>__<NORMALIZED_BILL_NO>
Example: 32AADFW7214K1Z5__FY2026-27__EST__32198
```
- Enforced inside a single atomic Firestore Transaction in `verifyInvoiceAndCreditReward` (`backend/functions/src/modules/loyalty.ts`).
- Document SHA-256 hashes act as a supplementary signal.
