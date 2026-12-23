# WARBA TRADERS — Motion Design System

## 1. Adaptive Motion Quality (`lib/core/motion/motion_system.dart`)
Managed via `motionQualityProvider` and controllable in **My Profile → Animation & Performance Mode**, with automatic OS accessibility override (`MediaQuery.disableAnimations`):
- **Premium Mode:** Full spring press feedback, one-shot gold wallet sheen sweep, auto-sliding hero carousel, staggered entrances, and confetti reward celebrations.
- **Balanced Mode:** Lightweight transitions and simplified decorative effects for mid-range devices.
- **Reduced Motion Mode:** Instant opacity transitions, zero continuous motion, zero haptics.

## 2. Timing & Physics Tokens
| Token | Duration / Spec | Usage |
|---|---|---|
| `MotionTokens.touch` | `100 ms` | Card & button press scale feedback |
| `MotionTokens.button` | `150 ms` | Nav pill indicator, toggle & icon switches |
| `MotionTokens.component` | `220 ms` | Expandable tiles, banner scaling, crossfades |
| `MotionTokens.page` | `280 ms` | Shared-axis, fade-through, and slide-up routes |
| `MotionTokens.cardEntrance` | `300 ms` | One-shot `StaggeredEntrance` sections |
| `MotionTokens.stagger` | `45 ms` | Section stagger interval (capped at 10 items) |
| `MotionTokens.celebration` | `1000 ms` | One-shot reward credit sparkle burst |
