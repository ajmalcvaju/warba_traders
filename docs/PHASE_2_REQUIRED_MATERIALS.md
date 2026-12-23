# WARBA TRADERS — Phase 2 Required Materials & Handoff Checklist

This document lists every missing business document, operational rule decision, and production credential needed to transition from Phase 1 (complete UI + backend architecture + dev fixtures) to Phase 2 (live production launch).

## 1. Missing Business Documents & Required Formats
| Material | Required Format | Modules Affected |
|---|---|---|
| Sample WARBA TRADERS GST Purchase Invoices (A4 + thermal) | PDF + 5–10 real phone photos | On-device ML Kit OCR parser & Admin Invoice Verification |
| Original POS / Tally Billing Export | `.xlsx` or `.csv` | Original Billing Records importer & auto-matcher |
| Master Product Catalogue | `.xlsx` or `.csv` + product image folder | Mobile Catalogue, Admin SKU Manager, Cloudinary batch upload |
| Official Employee Roster & Portraits | `.xlsx` + JPEG/PNG headshots | Staff Directory, CR80 ID Card Studio |
| Official ID Card Template & Authorized Signature | Figma/PDF + transparent PNG signature | CR80 & A4 Printable PDF generator |
| Legal Copy (Terms & Conditions, Privacy Policy) | Markdown / DOCX | Mobile Registration & Profile |

## 2. Business Decisions to Confirm
1. **Loyalty Eligibility:** Confirm whether 1% reward applies on pre-GST subtotal or grand total, and whether specific brands/categories carry bonus multipliers.
2. **Redemption Thresholds:** Confirm minimum cashout (`₹500`), step multiple (`₹100`), and any monthly payout cap.
3. **Department WhatsApp Numbers:** Visiting card provided Hardware (`+91 8089 983 111`), Electrical (`+91 8714 053111`), and Paints (`+91 8891 238 111`). Confirm whether Plumbing, Sanitary, Lighting, and Tools use `+91 9746 22 33 11` or separate lines.
4. **Public QR Domain:** Confirm custom domain (e.g., `https://verify.warbatraders.in`).

## 3. Production Credentials Required
- Firebase Production Project (`google-services.json`, `GoogleService-Info.plist`, Web SDK keys, Admin SDK service account)
- Cloudinary Production Cloud Name, API Key, and `CLOUDINARY_API_SECRET` (for Secret Manager)
- Firebase App Check keys (Play Integrity, App Attest, reCAPTCHA Enterprise)
