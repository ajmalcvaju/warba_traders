# WARBA TRADERS — Deployment Readiness Guide (Do Not Deploy Without Authorization)

## 1. Prerequisites for Production Cutover
1. Create Firebase production project (`asia-south1` Mumbai) and enable Auth, Firestore, Storage, Functions (Blaze), Cloud Messaging, and App Check.
2. Supply production `.env` variables (see `.env.example`), Android `google-services.json`, and iOS `GoogleService-Info.plist`.
3. Store `CLOUDINARY_API_SECRET` in Google Secret Manager:
   ```bash
   firebase functions:secrets:set CLOUDINARY_API_SECRET
   ```
4. Configure custom domain `verify.warbatraders.in` pointing to the Next.js Super Admin deployment for `/verify/[token]`.

## 2. Build & Verification Commands
```bash
npm run typecheck:contracts
npm run build:functions
npm run typecheck:admin
npm run build:admin

cd apps/mobile
flutter analyze
flutter test
flutter build apk --release --target-platform android-arm64
```
