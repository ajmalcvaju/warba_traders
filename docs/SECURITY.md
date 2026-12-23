# WARBA TRADERS — Security Architecture

## 1. Deny-by-Default Rules
- `firebase/firestore.rules` explicitly denies all unmatched paths (`match /{document=**} { allow read, write: if false; }`).
- `firebase/storage.rules` restricts invoice uploads to approved owners (`<10MB`, image/PDF only) and restricts payment proofs & CR80 PDFs to administrators.

## 2. Financial & Fraud Controls
- **Zero Client Balance Writes:** Customers/Plumbers cannot modify `loyaltyWallets`, `loyaltyTransactions`, `cashRedemptionRequests`, or `payments`.
- **Duplicate Invoice Guard:** Normalized invoice number + SHA-256 image hash checked against `invoiceRegistry` before approval.
- **OCR Trust Boundary:** On-device ML Kit OCR is strictly an assistive extraction tool; rewards are only credited after cross-matching `originalBillingRecords` and explicit administrator approval.
- **Manual Payout Governance:** No automated bank/UPI transfers are enabled; admins transfer manually and record the UTR reference in an immutable audit log.

## 3. Public QR Privacy Guard
- `publicStaffVerifications/{token}` uses 256-bit cryptographically random tokens (`crypto.randomBytes(32).toString('base64url')`).
- Collection listing (`allow list: if false`) prevents enumeration.
- Private employee fields (home address, DOB, personal mobile, emergency contact) are never written to the public projection.

## 4. Secret Management
- Cloudinary API Secret is stored exclusively in Google Secret Manager (`defineSecret("CLOUDINARY_API_SECRET")`) inside Cloud Functions.
- Firebase Admin SDK private keys are strictly server-only and never prefixed with `NEXT_PUBLIC_`.
