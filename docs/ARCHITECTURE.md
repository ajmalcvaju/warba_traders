# WARBA TRADERS — System Architecture

## 1. High-Level Ecosystem
All three surfaces share a single Firebase backend (`asia-south1` Mumbai region) and Cloudinary media CDN:
1. **Flutter Mobile App (`apps/mobile`)**: Single Dart/Flutter codebase for Android & iOS serving both **Plumbers** and **Customers**. Uses Riverpod + GoRouter (`StatefulShellRoute.indexedStack` for zero-reload tab switching) + Material 3 custom WARBA design system.
2. **Next.js Super Admin & Public QR Portal (`apps/admin-web`)**: Next.js 15 App Router with React Server Components, Tailwind CSS v4, Recharts analytics, interactive invoice verification workspace, live mobile/ID card previews, and login-free public QR verification at `/verify/[token]`.
3. **Firebase Backend (`firebase/` & `backend/functions/`)**:
   - **Firestore**: Query-driven collections with composite indexes and cursor pagination.
   - **Cloud Functions 2nd Gen**: Authoritative server-side mutations (`approveOrRejectUser`, `verifyInvoiceAndCreditReward`, `requestCashRedemption`, `recordManualCashPayout`, `issueEmployeeQrCard`, `revokeEmployeeQrCard`, `verifyEmployeeQrPublic`, `createCloudinaryUploadSignature`).
   - **Cloud Storage**: Protected storage for sensitive purchase invoices, manual payment proofs, and generated CR80 PDFs.
   - **Cloudinary**: Signed-upload CDN for public catalogue images, thumbnails, banners, and optimized employee portraits.

## 2. Financial Integrity Architecture
- Every monetary figure is stored and computed in **integer paise** (`₹148.50` = `14850`).
- Clients have **zero write access** to `loyaltyWallets`, `loyaltyTransactions`, `cashRedemptionRequests`, or `payments`.
- Every credit, reservation, payout, and refund executes inside an atomic Firestore Transaction and appends an immutable `loyaltyTransactions` ledger entry + `auditLogs` entry.
