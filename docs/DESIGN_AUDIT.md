# WARBA TRADERS — Design Audit (Phase 1)

## 1. Audited Assets Summary
All 42 supplied design and branding assets were inspected individually and cataloged in `design-reference/`:
- **17 Mobile App Screenshots** (`design-reference/mobile/01_*.png` – `17_*.png`)
- **22 Super Admin & Public QR Verification Screenshots** (`design-reference/admin/01_*.png` – `22_*.png`)
- **3 Official Branding Assets** (`design-reference/branding/`):
  - `warba_traders_logo.pdf` — Circular deep-maroon (`#7B131E`) architectural chevron emblem + stacked **WARBA** (Bold) / **TRADERS** (Light) geometric sans wordmark.
  - `visiting_card_front.jpg` — Official store details: Landline `0495 2966 291`, Mobile `+91 9746 22 33 11`, GSTIN `32AADFW7214K1Z5`, Email `warbatraders@gmail.com`, Address `Muttanchery Road, Pullaloor, Calicut`, 7 Departments (`PAINT | ELECTRICAL | PLUMBING | SANITARY | LIGHTING | HARDWARE | TOOLS`), subtle geometric cube-lattice watermark.
  - `visiting_card_back.jpg` — Department-specific contact lines: **Hardware** `+91 8089 983 111`, **Electrical** `+91 8714 053111`, **Paints** `+91 8891 238 111`, with watermark emblem and maroon framing lines.

## 2. Classification & Deduplication Findings
- **Mobile (17 screenshots = 17 unique screens):** Covers Splash, Onboarding, Login, Registration (Step 1 of 2), Account Under Review, Home, Product Categories, Product Listing, Product Details, Upload Purchase Bill, My Rewards, Redeem Cash, Redemption Submitted, Reward History, Payout Methods, Notifications, and My Profile.
- **Admin Web (22 screenshots = 21 unique views):** Screenshots `02_dashboard_top.jpg` and `03_dashboard_bottom.png` represent the top and bottom scroll regions of the single **Operations Dashboard** screen. Screenshots `17_public_qr_verified.png` and `18_public_qr_revoked.png` are public, login-free mobile-responsive QR verification pages hosted on the Next.js web app.
- **Role Distinction:** Mobile screens prominently feature the **Plumber** workflow (Gold Tier loyalty wallet, quick bill upload, trade experience, cashout via UPI/Bank/Store), while registration and admin views confirm both **Customer** and **Plumber** roles share the same core app with role-aware badges and optional trade details.

## 3. Existing Visual Strengths to Preserve
1. **Strong Brand Anchor:** Deep maroon (`#7B131E` / `#8C1623`) primary CTAs, dark burgundy loyalty cards, and warm gold (`#D4A351`) tier badges.
2. **Departmental Colour Coding:** Pastel category tiles (Cyan Plumbing, Amber Electrical, Sky Sanitary, Rose Hardware, Violet Lighting, Mint Paints, Gold Tools) create immediate visual scannability.
3. **Clear Operational Workflows:** Side-by-side OCR vs. Original Billing Record verification, manual payout governance with UTR capture, and live previews for mobile cards & corporate ID cards.

## 4. Opportunities for Premium Visual & UX Upgrades
1. **Broken/Placeholder Thumbnails in Reference Admin Screens:** Several admin reference screens (`06_product_catalogue`, `08_banners_and_home`, `14_staff_directory`, `15_add_employee_id_preview`, `16_id_cards_qr_studio`) showed broken `<img>` tags. Our implementation replaces these with crisp, styled vector/image thumbnails, initials avatars, and Cloudinary-ready loaders.
2. **Typography & Tabular Numerals:** Upgrade to **Plus Jakarta Sans** (headings/UI) + **Inter** (body/tables) with `tabular-nums` on every ₹ currency amount, KPI counter, SKU, and invoice number.
3. **Elevation, Depth & Surface Hierarchy:** Replace flat borders with refined layered surfaces (`#F8F9FC` canvas, pure `#FFFFFF` cards, hairline `rgba(15,23,42,0.06)` borders, soft ambient shadows, and subtle cube-lattice brand watermarks inspired by the official visiting card).
4. **Motion & Micro-interactions:** Add smooth GPU-composited transitions (tab indicators, wallet balance count-ups, collapsible sidebar, drawer/dialog springs, pull-to-refresh, reduced-motion respect).
5. **Missing Supporting Screens Added in Phase 1:**
   - Mobile: **Account Type Selection** (Customer vs. Plumber), **Forgot Password / Recovery**, **Account Rejected**, **Account Suspended**, **Bill Preview / Crop / OCR Status**, **My Bills History**, and **Search / Filter Sheet**.
   - Admin Web: **Categories & Brands Manager**, **Offers & Notifications**, **Departments & Designations**, **CR80 PDF Card Generator Preview**, **Public QR Invalid/Expired/Inactive states**.
