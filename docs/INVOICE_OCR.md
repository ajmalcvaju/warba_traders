# WARBA TRADERS — Purchase Invoice OCR Specification (`google_mlkit_text_recognition`)

## 1. Audited Real Invoice Samples (6 Documents)
Inspected `design-reference/phase2/invoices/`: `estimate_32198.pdf`, `estimate_32292.jpg`, `estimate_32310.jpg`, `estimate_32468_page1.jpg`, `estimate_32468_page2.jpg`, `estimate_32477.jpg`.

### Actual Fields Present on Real Bills
- **Title:** `ESTIMATE`
- **Customer / Tag:** `Name & Address ..........` (`SIDHIKKA ROLLING / KAKKODI SITE`, `CASH NEW`, `PAYTM`)
- **Bill No:** 5-digit numeric (`32198`, `32292`, `32310`, `32468`, `32477`)
- **Bill Date:** `DD/MM/YYYY` (`14/12/2026`, `15/12/2026`, `16/12/2026`)
- **SalesMan:** `AMEEN`, `RAFI`, `JARSHAD`
- **Line Items:** `S# | Particular | Qty | Unit | Price | Disc | NetAmt` (multi-page bills end with `Continued...`)
- **Totals:** `Total Amount`, `Total Discount`, `Bill Amount`, and Amount in Words.
- **Fields Absent:** No printed WARBA TRADERS logo/name, no GSTIN, no HSN/CGST/SGST columns, no customer mobile number.

## 2. Free On-Device OCR Architecture
- Uses `google_mlkit_text_recognition` (`TextRecognizer(script: TextRecognitionScript.latin)`) directly on Android/iOS at ₹0 cost per scan.
- Parsed deterministically by `WarbaEstimateParser` (`apps/mobile/lib/features/bills/domain/warba_estimate_parser.dart`) and mirrored in `packages/shared-contracts/src/index.ts`.
- Extraction limitations: Blurry thermal/crumpled paper, curved edges, or page-1-only uploads of multi-page `Continued...` bills require manual user correction and admin verification.
