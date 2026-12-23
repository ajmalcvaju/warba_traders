# WARBA TRADERS — Design Mapping (Screenshot -> Code)

## Mobile Application (`apps/mobile/lib/`)

| Reference Screenshot | Route | Implementation File |
|---|---|---|
| `01_splash_screen.png` | `/splash` | `features/auth/presentation/splash_screen.dart` |
| `02_onboarding_welcome.png` | `/welcome` | `features/auth/presentation/welcome_screen.dart` |
| `03_login_screen.png` | `/login` | `features/auth/presentation/login_screen.dart` |
| `04_create_account.png` | `/register` | `features/auth/presentation/register_screen.dart` |
| `05_account_under_review.png` | `/account-status/:state` | `features/auth/presentation/account_status_screen.dart` |
| `06_home_screen.png` | `/home` | `features/home/presentation/home_screen.dart` |
| `07_product_categories.png` | `/products` | `features/catalogue/presentation/categories_screen.dart` |
| `08_product_listing.png` | `/products/category/:slug` | `features/catalogue/presentation/product_listing_screen.dart` |
| `09_product_details.png` | `/products/:id` | `features/catalogue/presentation/product_detail_screen.dart` |
| `10_upload_purchase_bill.png` | `/bills` | `features/bills/presentation/upload_bill_screen.dart` |
| `11_my_rewards.png` | `/rewards` | `features/rewards/presentation/rewards_screen.dart` |
| `12_redeem_cash.png` | `/rewards/redeem` | `features/rewards/presentation/redeem_cash_screen.dart` |
| `13_redemption_submitted.png` | `/rewards/redeem/success` | `features/rewards/presentation/redemption_success_screen.dart` |
| `14_reward_history.png` | `/rewards/history` | `features/rewards/presentation/reward_history_screen.dart` |
| `15_payout_methods.png` | `/profile/payout-methods` | `features/profile/presentation/payout_methods_screen.dart` |
| `16_notifications.png` | `/notifications` | `features/notifications/presentation/notifications_screen.dart` |
| `17_my_profile.png` | `/profile` | `features/profile/presentation/profile_screen.dart` |

## Super Admin Web & Public QR (`apps/admin-web/src/app/`)

| Reference Screenshot(s) | Route | Implementation File |
|---|---|---|
| `01_admin_login.png` | `/login` | `app/login/page.tsx` |
| `02_dashboard_top.jpg`, `03_dashboard_bottom.png` | `/dashboard` | `app/(admin)/dashboard/page.tsx` |
| `04_pending_approvals.jpg` | `/users/pending` | `app/(admin)/users/pending/page.tsx` |
| `05_all_users.png` | `/users` | `app/(admin)/users/page.tsx` |
| `06_product_catalogue.png` | `/catalogue/products` | `app/(admin)/catalogue/products/page.tsx` |
| `07_add_edit_product.jpg` | `/catalogue/products/new` | `app/(admin)/catalogue/products/new/page.tsx` |
| `08_banners_and_home.png` | `/marketing/banners` | `app/(admin)/marketing/banners/page.tsx` |
| `09_invoice_verification.jpg` | `/bills/verification` | `app/(admin)/bills/verification/page.tsx` |
| `10_duplicate_alerts_ocr.png` | `/bills/duplicates` | `app/(admin)/bills/duplicates/page.tsx` |
| `11_original_billing_records.png` | `/bills/records` | `app/(admin)/bills/records/page.tsx` |
| `12_loyalty_wallets.png` | `/loyalty/wallets` | `app/(admin)/loyalty/wallets/page.tsx` |
| `13_cash_redemption_review.jpg` | `/loyalty/redemptions` | `app/(admin)/loyalty/redemptions/page.tsx` |
| `14_staff_directory.png` | `/staff/employees` | `app/(admin)/staff/employees/page.tsx` |
| `15_add_employee_id_preview.png` | `/staff/employees/new` | `app/(admin)/staff/employees/new/page.tsx` |
| `16_id_cards_qr_studio.png` | `/staff/id-cards` | `app/(admin)/staff/id-cards/page.tsx` |
| `17_public_qr_verified.png`, `18_public_qr_revoked.png` | `/verify/[token]` | `app/verify/[token]/page.tsx` |
| `19_reports_analytics.png` | `/reports` | `app/(admin)/reports/page.tsx` |
| `20_admin_roles.png` | `/system/roles` | `app/(admin)/system/roles/page.tsx` |
| `21_audit_logs.png` | `/system/audit-logs` | `app/(admin)/system/audit-logs/page.tsx` |
| `22_settings.png` | `/system/settings` | `app/(admin)/system/settings/page.tsx` |
