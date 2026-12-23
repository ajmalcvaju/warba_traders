# WARBA TRADERS — Firestore Database Schema (v1)

All documents include `schemaVersion: 1` and server timestamps (`createdAt`, `updatedAt`) to allow safe Phase 2 evolution.

## Core Collections
- `users/{uid}`: `{ fullName, phoneE164, role: "plumber"|"customer", accountStatus: "pending_approval"|"approved"|"rejected"|"suspended", address, district, city, pinCode, tradeExperience, payoutMethods: { upiId, bankName, accountLast4, ifsc }, schemaVersion }`
- `administrators/{uid}`: `{ fullName, email, adminRole: "super_admin"|"verification_manager"|"accounts_payouts"|"catalogue_editor", active }` *(strictly isolated from `employees`)*
- `categories/{slug}`, `subcategories/{id}`, `brands/{id}`: Catalogue taxonomy & department WhatsApp routing.
- `products/{id}`: `{ sku, name, department, brand, mrpPaise, offerPricePaise, inStock, featured, published, description, specifications: Record<string,string>, cloudinaryPublicId, enquiryCount }`
- `banners/{id}` & `homeConfig/mobile`: Dynamic hero banners and toggleable home section ordering.
- `purchaseInvoices/{id}`: `{ userId, invoiceNumber, storagePath, imageHashSha256, ocrExtracted, ocrConfidence, eligibleAmountPaise, rewardPaise, status, verifiedBy, verifiedAt }`
- `invoiceRegistry/{normalizedKey}`: Unique index preventing duplicate invoice numbers or duplicate image hashes.
- `originalBillingRecords/{billNo}`: POS/Tally synced store invoices (`billNo`, `billDate`, `customerMobile`, `eligibleAmountPaise`).
- `loyaltyWallets/{uid}`: `{ userId, availablePaise, pendingPaise, reservedPaise, lifetimeEarnedPaise, totalRedeemedPaise }` *(server-write only)*
- `loyaltyTransactions/{txId}`: Immutable append-only ledger (`type`, `amountPaise`, `invoiceId`, `redemptionId`, `description`, `createdAt`).
- `cashRedemptionRequests/{id}`: `{ userId, amountPaise, channel, payoutDestinationLabel, status, utrReference, processedBy, processedAt }`
- `employees/{id}`: Private HR record (name, code, DOB, blood group, phone, address, emergency contact).
- `employeeIdCards/{token}`: Lifecycle tracking (`employeeId`, `status`, `validUntil`, `scanCount`).
- `publicStaffVerifications/{token}`: Public-safe projection containing **ONLY** `{ employeeCode, fullName, designation, department, branch, photoUrl, status, validUntil }`.
- `auditLogs/{id}`: Immutable admin action trail.
- `dashboardMetrics/current`: Precomputed counters to eliminate full-collection scans on dashboard load.
- `businessSettings/default`: Store profile, GSTIN, reward basis points (`100` = 1%), minimum redemption paise (`50000` = ₹500).
