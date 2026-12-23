# WARBA TRADERS — Loyalty Engine & Cash Redemption

## 1. Integer-Paise Financial Engine
- All balances, invoice amounts, and rewards are computed in **integer paise** (`₹22,900.00` = `2290000 paise`; 1% reward = `22900 paise` = `₹229.00`).
- Every approved transaction records `rewardRuleVersion` (e.g., `v1-1pct`) and writes an immutable entry to `loyaltyTransactions`.

## 2. Manual Cash Redemption Governance
- Plumbers request redemption (minimum `₹500`, multiples of `₹100`, configurable in Settings) via `requestCashRedemption` Cloud Function.
- Available balance is atomically moved to `reservedPaise` to prevent concurrent overspending.
- Administrators execute payouts manually via **Cash at Store Counter**, **Manual UPI**, or **Manual Bank Transfer**, then record the UTR/reference in `recordManualCashPayout`. Rejecting a request atomically refunds `reservedPaise` back to `availablePaise`.
