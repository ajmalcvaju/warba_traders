# WARBA TRADERS — Motion & Animation System

## Timing Tokens
- **Micro-interactions** (chips, tabs, toggles): `140ms`
- **Component transitions** (sidebar collapse, cards, drawers): `200–220ms`
- **Page transitions**: `260–280ms`
- **Brand reveal / success confirmations**: `420–500ms`

## Performance & Accessibility Guardrails
- Animate only GPU-composited properties (`transform`, `opacity`).
- Never animate thousands of table rows or run continuous battery-draining background loops.
- Respect `MediaQuery.of(context).disableAnimations` in Flutter and `prefers-reduced-motion` on web.
