# WARBA TRADERS — Plumber App UI Enhancement Report (Pass 1 + Pass 2)

## Pass 2 Flagship Visual & Motion Overhaul
Moved the entire mobile application beyond default Material styling into a bespoke WARBA TRADERS commercial identity:

1. **Visiting-Card Architectural Lattice (`WarbaLatticeBackground`):** Subtle geometric diamond lattice inspired by the official WARBA TRADERS visiting card, rasterized once inside `RepaintBoundary` across Welcome, Home, and Redemption Success screens.
2. **True Scroll-Linked Parallax Carousel (`ParallaxPromoCarousel`):** As the user swipes promotional banners on Home, background architectural watermarks and foreground headlines glide at distinct depth speeds (`Transform.translate` + `Transform.scale`) while automatically pausing on drag and app background.
3. **Guided Laser Bill Scanner (`AnimatedInvoiceScannerFrame`):** Dark obsidian viewfinder with corner brackets and an animated gold laser scan line that runs **only** during active capture/OCR (zero idle battery drain).
4. **Custom Sliding-Capsule Floating Bottom Navigation (`router.dart`):** Replaced per-tab pill backgrounds with a smooth `AnimatedAlign` sliding maroon gradient capsule inside a `RepaintBoundary`-isolated floating dock, paired with spring icon scaling and haptics.
5. **Editorial Masked Typography & Complete Screen Coverage:** Added `AnimatedTypographyReveal` on Welcome, dark-obsidian hero showcase, gradient-tinted watermarked department cards on Categories, plumber quick-action dock on Home, animated timeline on Redemption Success, swipe/tap-to-read animated indicators on Notifications, and morphing Save button on Payout Methods.
