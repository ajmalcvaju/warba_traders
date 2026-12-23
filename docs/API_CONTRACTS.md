# WARBA TRADERS — API & Cloud Function Contracts (v1)

All callable Cloud Functions run on Firebase Functions 2nd Gen in `asia-south1` and validate inputs with Zod (`packages/shared-contracts`).

| Function | Type | Auth Required | Purpose |
|---|---|---|---|
| `approveOrRejectUser` | Callable | Admin (`super_admin` / `verification_manager`) | Approve, reject, or suspend Customer/Plumber + sync custom claims + init wallet |
| `verifyInvoiceAndCreditReward` | Callable | Admin (`super_admin` / `verification_manager` / `accounts_payouts`) | Verify bill & atomically credit 1% reward in integer paise |
| `requestCashRedemption` | Callable | Approved User | Reserve available balance (min ₹500, multiples of ₹100) & queue payout |
| `recordManualCashPayout` | Callable | Admin (`super_admin` / `accounts_payouts`) | Record manual UPI/Bank/Store UTR or reject & refund reserved balance |
| `issueEmployeeQrCard` | Callable | `super_admin` | Generate 256-bit QR token & publish privacy-filtered public verification projection |
| `revokeEmployeeQrCard` | Callable | `super_admin` | Immediately revoke QR token across public verification page |
| `verifyEmployeeQrPublic` | HTTP GET | Public (CORS) | Resolve `?token=...` into `verified`, `revoked`, `expired`, `inactive`, or `not_found` |
| `createCloudinaryUploadSignature` | Callable | Admin | Return short-lived SHA-1 upload signature without exposing API secret |
