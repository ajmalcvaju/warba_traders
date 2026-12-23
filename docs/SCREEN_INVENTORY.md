# WARBA TRADERS — Screen Inventory

## A. Mobile Application (Flutter — 17 Referenced + 7 Supporting Screens)

| # | Reference File | Screen Name | Audience | Route (GoRouter) |
|---|---|---|---|---|
| M01 | `mobile/01_splash_screen.png` | Animated Brand Splash | Shared | `/splash` |
| M02 | `mobile/02_onboarding_welcome.png` | Welcome / Onboarding | Shared | `/welcome` |
| M03 | `mobile/03_login_screen.png` | Sign In (Mobile + Password) | Shared | `/login` |
| M04 | `mobile/04_create_account.png` | Create Account (Customer / Plumber) | Shared | `/register` |
| M05 | `mobile/05_account_under_review.png` | Account Under Review | Shared | `/account-status/pending` |
| M06 | `mobile/06_home_screen.png` | Home Dashboard | Shared (Role-aware) | `/home` |
| M07 | `mobile/07_product_categories.png` | Product Categories (7 Depts) | Shared | `/products` |
| M08 | `mobile/08_product_listing.png` | Category Product Listing & Filters | Shared | `/products/category/:slug` |
| M09 | `mobile/09_product_details.png` | Product Details & WhatsApp Enquiry | Shared | `/products/:id` |
| M10 | `mobile/10_upload_purchase_bill.png` | Upload Purchase Bill (Camera/Gallery/PDF) | Plumber & Customer | `/bills` |
| M11 | `mobile/11_my_rewards.png` | Loyalty Rewards Wallet | Plumber & Customer | `/rewards` |
| M12 | `mobile/12_redeem_cash.png` | Redeem Cash Request | Plumber & Customer | `/rewards/redeem` |
| M13 | `mobile/13_redemption_submitted.png` | Cash Redemption Confirmation | Plumber & Customer | `/rewards/redeem/success` |
| M14 | `mobile/14_reward_history.png` | Reward & Cashout History | Plumber & Customer | `/rewards/history` |
| M15 | `mobile/15_payout_methods.png` | Saved Payout Methods (UPI / Bank) | Plumber & Customer | `/profile/payout-methods` |
| M16 | `mobile/16_notifications.png` | Notifications Center | Shared | `/notifications` |
| M17 | `mobile/17_my_profile.png` | My Profile & Store Info | Shared | `/profile` |
| S01 | *(Supporting)* | Forgot Password / Recovery | Shared | `/forgot-password` |
| S02 | *(Supporting)* | Account Rejected Notice | Shared | `/account-status/rejected` |
| S03 | *(Supporting)* | Account Suspended Notice | Shared | `/account-status/suspended` |
| S04 | *(Supporting)* | Bill Upload History & OCR Status | Plumber & Customer | `/bills/history` |
| S05 | *(Supporting)* | Global Product Search | Shared | `/search` |

## B. Super Admin Web & Public QR Verification (Next.js — 22 Referenced Screenshots -> 21 Unique Routes)

| # | Reference File(s) | Screen Name | Route (App Router) |
|---|---|---|---|
| A01 | `admin/01_admin_login.png` | Super Admin Sign In | `/login` |
| A02 | `admin/02_dashboard_top.jpg`, `admin/03_dashboard_bottom.png` | Operations Dashboard (KPIs, Charts, Queue) | `/dashboard` |
| A03 | `admin/04_pending_approvals.jpg` | Registration Approval Queue | `/users/pending` |
| A04 | `admin/05_all_users.png` | Customer & Plumber Directory | `/users` |
| A05 | `admin/06_product_catalogue.png` | Product Catalogue & Enquiry SKUs | `/catalogue/products` |
| A06 | `admin/07_add_edit_product.jpg` | Add / Edit Product + Mobile Preview | `/catalogue/products/new` & `/catalogue/products/[id]` |
| A07 | `admin/08_banners_and_home.png` | Promotional Banners & Mobile Home Builder | `/marketing/banners` |
| A08 | `admin/09_invoice_verification.jpg` | Invoice Verification Workspace (OCR vs POS) | `/bills/verification` |
| A09 | `admin/10_duplicate_alerts_ocr.png` | Duplicate Alerts & OCR Failures | `/bills/duplicates` |
| A10 | `admin/11_original_billing_records.png` | Original Billing Records (POS/Tally Sync) | `/bills/records` |
| A11 | `admin/12_loyalty_wallets.png` | Loyalty Wallets & Immutable Ledger | `/loyalty/wallets` |
| A12 | `admin/13_cash_redemption_review.jpg` | Cash Redemption Review & Manual Payout | `/loyalty/redemptions` |
| A13 | `admin/14_staff_directory.png` | Staff Directory & Digital Identity | `/staff/employees` |
| A14 | `admin/15_add_employee_id_preview.png` | Add Employee & Live Vertical ID Preview | `/staff/employees/new` |
| A15 | `admin/16_id_cards_qr_studio.png` | Corporate Digital ID Card Studio & CR80 PDF | `/staff/id-cards` |
| A16 | `admin/17_public_qr_verified.png` | Public Staff QR Verification (Active) | `/verify/[token]` |
| A17 | `admin/18_public_qr_revoked.png` | Public Staff QR Verification (Revoked/Expired/Invalid) | `/verify/[token]` |
| A18 | `admin/19_reports_analytics.png` | Business & Financial Reports | `/reports` |
| A19 | `admin/20_admin_roles.png` | Administrator Accounts & RBAC Matrix | `/system/roles` |
| A20 | `admin/21_audit_logs.png` | Immutable Audit Trail | `/system/audit-logs` |
| A21 | `admin/22_settings.png` | Store, Loyalty & Verification Settings | `/system/settings` |
