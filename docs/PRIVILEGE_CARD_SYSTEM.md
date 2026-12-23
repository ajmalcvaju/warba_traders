# WARBA TRADERS — Plumber Privilege Card & Employee ID System

## 1. Strict Card Type Separation
| Attribute | Plumber Privilege Card | Employee ID Card |
|---|---|---|
| ID Prefix | `WT-PLB-000001` (configurable) | `WT-EMP-000001` (configurable) |
| Card Title Pill | Crimson `Privilege Card` | Dark Slate `Employee ID Card` |
| Relationship | Authorized Trade Member (**not** an employee) | WARBA TRADERS Staff (0 Admin Access) |
| Front Content | Logo, Address, Photo + Trade Badge, Name, `Registered Plumber`, Member ID, DOB, Blood Group, Issued/Valid, Real QR | Logo, Address, Photo + Staff Badge, Name, Role/Dept, Employee ID, DOB, Blood Group, Issued/Valid, Real QR |
| Back Content | Exact 11 Product Range Tiles + Store Contact Wave (`8089983111 \| 8714053111`) | Same shared WARBA TRADERS branding |

## 2. Unique ID & QR Token Generation
- Sequential IDs are generated atomically inside a Firestore Transaction on `systemCounters/cardSequences` (`backend/functions/src/modules/staffQr.ts`) to prevent collisions under concurrent issuance.
- Each QR code encodes **ONLY** `https://verify.warbatraders.in/verify/<256-bit-random-token>`. DOB, blood group, mobile, and address are never encoded in the QR or exposed on `/verify/[token]`.
- Public verification pages emit `X-Robots-Tag: noindex, nofollow` and Next.js `robots: { index: false, follow: false }`.

## 3. Printable CR80 PDF & 300 DPI PNG Generation
Implemented in `apps/admin-web/src/lib/card-export.ts` using `jspdf` + `qrcode` + HTML5 Canvas:
- True vertical CR80 PDF (`54 mm × 85.6 mm`, optional `3 mm` bleed → `60 mm × 91.6 mm`): Front-only, Back-only, Combined 2-page, and A4 Print Sheet with crop guides.
- Genuine 300 DPI PNG export (`638 px × 1011 px`) for both Front and Back.
