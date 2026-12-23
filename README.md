# WARBA TRADERS — Full-Stack Mobile & Web Ecosystem (Phase 1)

Commercial software ecosystem for **WARBA TRADERS** (Muttanchery Road, Pullaloor, Calicut — Paint, Electrical, Plumbing, Sanitary, Lighting, Hardware & Tools).

## Monorepo Architecture
```text
warba_traders/
  apps/
    mobile/             # Flutter stable (Android & iOS) — 17 referenced + 5 supporting screens
    admin-web/          # Next.js 15 App Router Super Admin + Public Staff QR Verification
  backend/
    functions/          # Firebase Cloud Functions 2nd Gen (asia-south1, TypeScript strict)
  packages/
    shared-contracts/   # Shared Zod schemas, integer-paise currency math & brand constants
  firebase/             # Deny-by-default Firestore & Storage Security Rules + composite indexes
  design-reference/     # Audited 17 mobile + 22 admin screenshots + 3 official branding assets
  assets/branding/      # Official logo PDF, vector SVG & visiting card front/back
  docs/                 # Complete Phase 1 architecture, security, performance & Phase 2 handoff docs
```

## Quick Start (Development)
### 1. Next.js Super Admin & Public QR Verification
```bash
npm install
npm run dev:admin
# Opens http://localhost:3000 (Super Admin Dashboard)
# Public QR Verification preview: http://localhost:3000/verify/WT-EMP-0024 (Active)
#                                 http://localhost:3000/verify/WT-EMP-0019 (Revoked)
```

### 2. Flutter Mobile Application (Android & iOS)
```bash
cd apps/mobile
flutter pub get
flutter run
```

### 3. Firebase Backend & Cloud Functions
```bash
npm run build:functions
# Start local emulators (requires firebase-tools):
# firebase emulators:start
```

## Documentation Index
See `docs/` for `ARCHITECTURE.md`, `DESIGN_AUDIT.md`, `SCREEN_INVENTORY.md`, `DESIGN_MAPPING.md`, `BRAND_GUIDELINES.md`, `DATABASE_SCHEMA.md`, `SECURITY.md`, `COST_OPTIMIZATION.md`, `IMPLEMENTATION_STATUS.md`, and `PHASE_2_REQUIRED_MATERIALS.md`.
