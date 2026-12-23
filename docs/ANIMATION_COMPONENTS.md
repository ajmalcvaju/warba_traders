# WARBA TRADERS — Reusable Animation Component Library

Located in `apps/mobile/lib/core/motion/animated_components.dart` and `apps/mobile/lib/app/router.dart`:

- `AnimatedPremiumCard`: Spring-scale tap feedback (`0.975`) with elevation response and light haptics.
- `StaggeredEntrance`: One-shot mount entrance animation (never replays on parent rebuilds).
- `AnimatedGradientButton`: Spring-press maroon/emerald gradient CTA with morphing loading spinner, success state, and duplicate-tap prevention.
- `AnimatedCounter`: Tabular-numeral (`FontFeature.tabularFigures()`) smooth interpolation for confirmed INR balances.
- `AnimatedWalletCard`: Signature fintech wallet card wrapped in `RepaintBoundary` with one-shot gold light sheen sweep and expandable Pending/Reserved breakdown.
- `AnimatedProductCard`: Hero-transition-enabled product card with spring press and WhatsApp enquiry action.
- `AnimatedSearchBar`: Focus-highlighted debounced (`220ms`) search input with animated clear/filter switcher.
- `AnimatedExpandableTile`: Smooth height + chevron rotation for specs, timelines, and profile settings.
- `AnimatedSkeleton`: Shimmer placeholder that disposes its controller cleanly when unmounted.
- `AnimatedEmptyState`: Branded empty state with clear next-action button.
- `AnimatedInvoiceTimeline`: Step-by-step verification status timeline (Submitted → Pending/Under Review → Approved & Credited / Rejected).
- `showRewardCelebrationDialog`: Lightweight `CustomPainter` sparkle burst + animated checkmark.
- `_FloatingWarbaBottomNavShell`: Floating pill bottom navigation bar with spring icon scaling, haptics, and `StatefulShellRoute.indexedStack` state preservation.
