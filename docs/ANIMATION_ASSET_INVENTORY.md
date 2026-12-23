# WARBA TRADERS — Animation Asset Inventory

All Phase 1 animations are implemented using zero-overhead native Flutter controllers, `CustomPainter`, and `flutter_animate` — avoiding heavy third-party binary bundles at startup.

| Effect | Implementation | Lifecycle |
|---|---|---|
| Brand Emblem Reveal | Native `AnimationController` + `WarbaEmblem` CustomPainter | One-shot on splash, disposed on exit |
| Wallet Gold Sheen Sweep | Native `AnimationController` inside `RepaintBoundary` | One-shot (`1400ms`), skipped in Reduced Motion |
| Balance Interpolation | `TweenAnimationBuilder` with `tabularFigures` | Runs on confirmed value change only |
| Promotional Carousel | `PageView.builder` + `WidgetsBindingObserver` timer | Pauses on drag & app background |
| Reward Credit Celebration | `CustomPainter` (`_SparkleBurstPainter`) + `ScaleTransition` | One-shot (`1000ms`), disposed on close |
| Shimmer Skeleton | `AnimationController` (`repeat(reverse: true)`) | Disposed immediately when loaded |
| Navigation Transitions | `CustomTransitionPage` (fade-through, shared-axis, slide-up) | Respects `MediaQuery.disableAnimations` |
