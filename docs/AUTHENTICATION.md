# WARBA TRADERS — Authentication & Authorization Architecture

## 1. Mobile-Number-and-Password on Firebase Auth
To preserve the exact `+91 Mobile Number + Password` UX shown in the supplied mobile screens without custom password storage:
- Each mobile registration maps `+91XXXXXXXXXX` to a deterministic internal Firebase Auth identifier (`91XXXXXXXXXX@auth.warbatraders.in`) with Firebase Auth handling password hashing (scrypt), session tokens, and rate limiting.
- Optional SMS OTP verification on registration and password recovery will be bound in Phase 2 once Firebase Blaze / SMS quota is enabled.
- No plaintext passwords are ever stored in Firestore.

## 2. Administrator Approval Gate
- Newly registered Customers and Plumbers receive custom claim `accountStatus: "pending_approval"` and are routed to `/account-status/pending`.
- Calling `approveOrRejectUser` (Cloud Function) atomically updates `users/{uid}`, initializes `loyaltyWallets/{uid}`, writes an `auditLogs` record, and updates Firebase Auth custom claims (`accountStatus: "approved"`).

## 3. Strict Isolation of Staff vs. Administrators
- `employees/{id}` records have **zero** Firebase Auth login capability.
- Only explicit accounts in `administrators/{uid}` with `admin: true` and `adminRole` custom claims can access the Next.js Super Admin portal.
