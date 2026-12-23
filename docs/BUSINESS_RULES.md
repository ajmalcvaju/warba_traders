# WARBA TRADERS — Business Rules & Discrepancy Register (Phase 2)

## 1. Confirmed Business Rules
- **Loyalty Earn Rate (Confirmed by Owner):** `₹100` eligible purchase = `₹1` cash reward (`1%` = `100 bps`), calculated strictly on post-discount **`Bill Amount`** in integer paise (`floor(eligibleBillAmountPaise * bps / 10000)`).
- **Redemption Mode:** Cash rewards only (Cash at Store Counter, Manual UPI, Manual Bank Transfer). Automated bank transfers and payment gateways are disabled.
- **Role Isolation:** Plumbers are **authorized trade members** issued **Plumber Privilege Cards (`WT-PLB-XXXXXX`)** and are **never** treated as WARBA TRADERS employees. Staff receive separate **Employee ID Cards (`WT-EMP-XXXXXX`)** with zero admin login capability.
- **Invoice Verification Gate (Confirmed by Owner):** Real WARBA TRADERS `ESTIMATE` slips can represent either paid purchases or unpaid quotations and have no printed merchant header or GSTIN. Therefore, OCR extraction is strictly assistive, and explicit manual Super Admin cross-check against paid POS sales records is mandatory before crediting any reward.

## 2. Resolved Brand Address Standard (Confirmed by Owner)
- **Official Store Address:** `Muttanchery Road, Pullaloor, Calicut` (confirmed from Visiting Card; standardized across Digital ID Cards, PDF/PNG exports, Public QR Verification, and Mobile App).
- **Phone Contacts:** Primary `+91 9746 22 33 11` / Landline `0495 2966 291`; Vertical ID Card footer `8089983111 | 8714053111`.
- All store branding fields remain editable in **Admin → System → Settings**.
