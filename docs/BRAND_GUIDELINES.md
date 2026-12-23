# WARBA TRADERS — Brand Guidelines & Premium Multicolour Design System

## 1. Official Brand Identity (Extracted from Logo & Visiting Card)
- **Business Name:** WARBA TRADERS
- **Tagline:** *Build Better. Earn More.*
- **Address:** Muttanchery Road, Pullaloor, Calicut, Kerala
- **GSTIN:** `32AADFW7214K1Z5`
- **Primary Phone / WhatsApp:** `+91 9746 22 33 11` | **Landline:** `0495 2966 291`
- **Email:** `warbatraders@gmail.com`
- **Department Hotlines (Visiting Card Back):**
  - Hardware: `+91 8089 983 111`
  - Electrical: `+91 8714 053111`
  - Paints: `+91 8891 238 111`
- **7 Core Departments:** Paint · Electrical · Plumbing · Sanitary · Lighting · Hardware · Tools

## 2. Colour Palette & Design Tokens

### Primary Brand Tokens
| Token | Hex | Usage |
|---|---|---|
| `brand-primary` | `#7B131E` | Official logo maroon, primary CTAs, active accents |
| `brand-primary-hover` | `#961926` | Hover / elevated maroon state |
| `brand-primary-deep` | `#4E0A12` | Gradient anchor for wallet cards, admin login panel, ID headers |
| `brand-primary-soft` | `#FDF2F3` | Soft active nav pill, subtle highlights |
| `brand-gold` | `#D4A351` | Loyalty Gold tier, Platinum progress bar, premium highlights |
| `brand-gold-soft` | `#FEF8EC` | Reward earn banners, tier badges |

### Neutral Surface Tokens
| Token | Hex | Usage |
|---|---|---|
| `canvas` | `#F6F8FB` | App & dashboard background canvas |
| `surface` | `#FFFFFF` | Cards, drawers, modals, topbar, sidebar |
| `surface-muted` | `#F1F5F9` | Input fills, secondary chips, subtle tables |
| `border` | `#E2E8F0` | Hairline dividers and card outlines |
| `ink-primary` | `#0F172A` | Headings, primary data, currency values |
| `ink-secondary` | `#475569` | Body text, form labels |
| `ink-muted` | `#94A3B8` | Captions, placeholders, timestamps |

### Semantic Status Tokens
| Semantic | Accent | Soft Surface | Usage |
|---|---|---|---|
| `success` | `#059669` | `#ECFDF5` | Verified bills, active accounts, credited rewards, WhatsApp CTAs |
| `warning` | `#D97706` | `#FFFBEB` | Pending review, processing payouts, OCR low-confidence |
| `danger` | `#DC2626` | `#FEF2F2` | Duplicate fraud alerts, rejected bills, revoked ID cards |
| `info` | `#2563EB` | `#EFF6FF` | Links, department counts, Plumber role badges |

### 7 Department Accent Tokens (Multicolour System)
| Department | Icon / Accent | Soft Card Tint |
|---|---|---|
| Plumbing | `#0891B2` | `#ECFEFF` |
| Electrical | `#EA580C` | `#FFF7ED` |
| Sanitary | `#2563EB` | `#EFF6FF` |
| Hardware | `#BE123C` | `#FFF1F2` |
| Lighting | `#7C3AED` | `#F5F3FF` |
| Paints | `#059669` | `#ECFDF5` |
| Power & Hand Tools | `#CA8A04` | `#FEFCE8` |

## 3. Typography
- **Display & UI Headings:** `Plus Jakarta Sans` (Weights: 600, 700, 800)
- **Body, Forms & Tables:** `Inter` (Weights: 400, 500, 600)
- **Financial & Monospace Codes:** Tabular numerals (`font-variant-numeric: tabular-nums`) on all `₹` currency values, invoice numbers (`WT-26-8841`), SKUs (`WT-PLB-104`), and employee IDs (`WT-EMP-0024`).

## 4. Radii, Shadows & Motion
- **Border Radii:** `sm: 8px`, `md: 12px`, `lg: 16px`, `xl: 20px`, `pill: 9999px`
- **Ambient Elevation:** `0 1px 2px rgba(15,23,42,0.04), 0 8px 24px -12px rgba(15,23,42,0.08)`
- **Motion Timing:** Micro-interactions `120ms`, component transitions `200ms`, page transitions `260ms`, reward celebrations `500ms`. Always respect `prefers-reduced-motion` / `MediaQuery.disableAnimations`.
