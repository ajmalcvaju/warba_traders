# WARBA TRADERS — Firestore Query Plan & Pagination Strategy

All list queries use composite indexes (`firebase/firestore.indexes.json`) and cursor-based pagination (`startAfterDocument`). Full collection downloads are prohibited.

| Screen / Module | Collection | Query & Index | Page Size |
|---|---|---|---|
| Mobile Category Products | `products` | `where(published==true).where(department==slug).orderBy(createdAt, desc)` | 20 |
| Mobile Featured Products | `products` | `where(published==true).where(featured==true).orderBy(createdAt, desc)` | 10 |
| Mobile Reward History | `loyaltyTransactions` | `where(userId==uid).orderBy(createdAt, desc)` | 20 |
| Mobile Notifications | `notifications` | `where(userId==uid).orderBy(createdAt, desc)` | 20 |
| Admin Pending Approvals | `users` | `where(accountStatus=='pending_approval').where(role==r).orderBy(createdAt, desc)` | 25 |
| Admin Invoice Queue | `purchaseInvoices` | `where(status=='pending_review').orderBy(submittedAt, desc)` | 20 |
| Admin Redemptions | `cashRedemptionRequests` | `where(status=='processing').orderBy(requestedAt, desc)` | 20 |
| Admin Dashboard KPIs | `dashboardMetrics/current` | Single document read (`getDoc`) — **1 read total** | 1 |
| Public Staff QR Verify | `publicStaffVerifications/{token}` | Direct document `get` by cryptographically random token (`list` denied) | 1 |
