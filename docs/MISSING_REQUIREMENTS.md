# WARBA TRADERS — Missing Requirements & Outstanding Decisions (Phase 2)

This document tracks business documents, operational rules, and production credentials not yet supplied in Phase 1. All Phase 1 modules are architected with configurable rule models and emulator/development adapters so Phase 2 materials drop in cleanly without refactoring.

## 1. Missing Business Documents
- [ ] Official WARBA TRADERS sample GST purchase invoices (PDF & photographed thermal/A4 copies) to finalize OCR field parsers.
- [ ] Original POS / Tally billing export Excel/CSV sample to confirm exact column headers.
- [ ] Master Product Catalogue Excel/CSV (SKUs, categories, subcategories, brands, MRPs, technical specs, images).
- [ ] Official Employee Roster & authorized photographs.
- [ ] Official Employee ID Card template & authorized signatory PNG (transparent background).
- [ ] Privacy Policy & Terms and Conditions legal copy.

## 2. Business Rules Requiring Confirmation
- [ ] Final loyalty rate overrides (e.g., category-specific multipliers, GST-exclusive vs. GST-inclusive eligible total, Platinum tier threshold).
- [ ] Final cash redemption rules (minimum amount, multiples, daily/monthly caps, supported channels: UPI / Bank / Store Counter).
- [ ] Department-specific WhatsApp routing for remaining 4 departments (Plumbing, Sanitary, Lighting, Tools — Hardware, Electrical, and Paints numbers were extracted from the visiting card back).
- [ ] Authentication flow confirmation: Mobile-number-and-password mapped to Firebase Auth synthetic email (`<e164>@auth.warbatraders.in`) + optional SMS OTP verification on registration & password reset.
- [ ] Public QR verification custom domain (e.g., `https://verify.warbatraders.in/verify/[token]`).

## 3. Production Credentials Required for Phase 2 Deployment
- [ ] Firebase Project ID, Web SDK config, Android `google-services.json`, iOS `GoogleService-Info.plist`, Admin SDK service account.
- [ ] Cloudinary Cloud Name, API Key, and server-side API Secret (for signed uploads).
- [ ] Firebase App Check keys (Play Integrity, App Attest, reCAPTCHA Enterprise).
