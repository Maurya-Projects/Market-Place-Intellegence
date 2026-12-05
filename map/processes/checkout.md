---
type: process
status: verified
consumes:
  - ../objects/billing/order-payment.md
  - ../objects/billing/wallet.md
produces:
  - ../objects/billing/wallet.md
verified: 2026-12-06
commit: 394ddec
---

# Checkout

Buy a credit pack (or plan) via Razorpay; on verify/webhook, grant credits to the workspace wallet.

## Input → Movement → Output

Pack selection + auth in → Order/Payment with provider → ledger grant increasing available credits.

## Why this shape

Provider confirmation is the source of truth for money movement; local ledger grant must be idempotent on webhook replay.

## Steps

1. `create-checkout` builds Razorpay order — `src/app/api/v1/payments/create-checkout/`
2. Client pays; `verify-checkout` and/or Razorpay webhook confirm — `payments/verify-checkout`, `payments/webhooks/razorpay`
3. Credit grant through wallet helpers — `src/lib/billing/wallet.ts`
4. Sandbox simulate-pay is test-only — must not enable in production (`prompt.md`)

## If you change this

- **Hits:** invoices, credit packs, subscription rows, billing UI modal
- **Does not hit:** scrape HTML adapters

## Surfaces

| Surface | Role |
|---|---|
| Payments API | write |
| Billing dashboard | trigger |

## See

- Objects: [order-payment](../objects/billing/order-payment.md), [wallet](../objects/billing/wallet.md)
