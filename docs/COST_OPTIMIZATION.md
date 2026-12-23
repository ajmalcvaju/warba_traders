# WARBA TRADERS — Firebase & Cloud Cost Optimization

1. **Zero `minInstances` on Cloud Functions 2nd Gen:** Configured in `backend/functions/src/index.ts` (`minInstances: 0`, `memory: 256MiB`, `region: asia-south1`) so idle costs remain near zero.
2. **Precomputed Dashboard Metrics:** Operations Dashboard reads `dashboardMetrics/current` (1 Firestore read) instead of scanning thousands of user/invoice documents.
3. **Cursor Pagination & Composite Indexes:** Strict page sizes (20–25 docs) across products, invoices, wallets, and notifications.
4. **Free On-Device OCR First:** Google ML Kit Text Recognition runs locally on Android/iOS at ₹0 per scan; Cloud Vision API remains an optional Phase 2 fallback only if needed.
5. **Cloudinary Responsive Thumbnails:** Prevents redundant full-resolution bandwidth charges.
