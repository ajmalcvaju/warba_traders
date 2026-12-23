# WARBA TRADERS — Cloudinary Media Setup

## 1. Media Scope
- **Cloudinary (Public/Optimized CDN):** Product photos & thumbnails, category icons, brand logos, promotional hero banners, authorized staff portraits.
- **Firebase Cloud Storage (Protected Private):** Customer purchase invoice photos/PDFs, manual cashout payment proofs, generated CR80/A4 employee ID PDFs.

## 2. Signed Upload Security
- Upload signatures are generated exclusively on the server via `createCloudinaryUploadSignature` in `backend/functions/src/modules/cloudinary.ts`.
- Store `CLOUDINARY_API_SECRET` in Google Secret Manager (`firebase functions:secrets:set CLOUDINARY_API_SECRET`). Never expose it to Flutter or browser bundles.

## 3. Delivery Presets
Use `f_auto,q_auto` with bounded dimensions (`w_320,h_320,c_fill` for product listing thumbnails, `w_1080,c_limit` for hero banners) to avoid downloading full-resolution originals on mobile networks.
