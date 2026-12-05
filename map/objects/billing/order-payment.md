---
type: object
cluster: billing
universe: live
status: verified
entity: src/lib/payments/razorpay.ts
verified: 2026-12-06
commit: 394ddec
---

# Orders and Razorpay payments

Checkout creates an `Order` + Razorpay order; verify/webhook grants credits. Amounts are integer minor units (paise).

## Why this shape

Payment provider state is external; local `Order`/`Payment` rows plus webhook idempotency keep ledger grants once-only.

## Shape

- Prisma: `Order`, `Payment`, `PaymentWebhookEvent`, `Invoice`, `CreditPack`, `Plan`, `Subscription`
- Routes: `src/app/api/v1/payments/*`, billing invoice/wallet routes
- Sandbox simulate-pay must stay non-production

Citations: `src/lib/payments/razorpay.ts`, `prisma/schema.prisma` `Order` / `Payment`, `prompt.md` money + sandbox rules

## Connected to

- **owns:** checkout lifecycle
- **owned-by:** billing UI modal
- **joins:** [wallet](wallet.md)
- **looks-like-but-is-not:** credit *reservation* for scrapes (no Razorpay)

## If you change this

- **Hits:** create/verify checkout, Razorpay webhook, credit pack purchase grants, monthly plan → Subscription row used by workspace quota
- **Does not hit:** competitor mapping schema, review theme extraction

## Surfaces

| Surface | Role |
|---|---|
| Payments API | write |
| Webhook | write |
| Dashboard billing | read/trigger; checkout catalog is packs or monthly plans |
