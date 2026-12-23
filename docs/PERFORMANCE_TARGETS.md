# WARBA TRADERS — Performance Targets & Profiling Plan

## Next.js Super Admin Web
- Lighthouse Performance: `>= 90`
- LCP: `<= 2.5s` | INP: `<= 200ms` | CLS: `<= 0.1`
- Strategy: App Router code splitting, Server Components for static/public routes (`/verify/[token]`), zero full-collection downloads, tabular numerals to eliminate layout shift.

## Flutter Mobile (Android & iOS)
- Target `60 FPS` scrolling and transitions on mid-range Android devices.
- Strategy: `StatefulShellRoute.indexedStack` prevents tab reload jank; `const` constructors throughout; bounded `ListView`/`GridView` builders; cached network thumbnails.
- Profile with Flutter DevTools (Frame Rendering & Memory tabs) on physical Android hardware in Phase 2.
