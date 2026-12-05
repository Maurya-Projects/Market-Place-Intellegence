---
type: object
cluster: billing
universe: live
status: verified
entity: src/lib/billing/wallet.ts
verified: 2026-12-06
commit: 394ddec
---

# Wallet / credits

Workspace credit balance with reserve → settle/release and FIFO expiry for promotional grants.

## Why this shape

Money-like credits must be integer and atomic: concurrent scrapes cannot double-spend. Reservations exist so a job can hold credits before provider calls succeed.

## Shape

- Prisma: `Wallet`, `CreditLedger`, `CreditReservation`
- API surface in `wallet.ts`: reserve, settle/release, expire, summaries
- Idempotency via unique keys on ledger mutations
- Purchased packs do not expire; promotional/subscription grants do (30 days)

Citations: `src/lib/billing/wallet.ts:1`, `src/lib/billing/wallet.ts:29`, `prisma/schema.prisma` models `Wallet` / `CreditLedger`

## Connected to

- **owns:** available/reserved balances
- **owned-by:** billing + scrape job sagas
- **joins:** [order-payment](order-payment.md), [scrape-job](../scraper/scrape-job.md)
- **looks-like-but-is-not:** Razorpay order amount (`*Minor` paise fields)

## If you change this

- **Hits:** scrape job create saga, checkout credit grants, admin credit adjust, expire-credits job
- **Does not hit:** Atlaskit UI components, Google OAuth token format

## Surfaces

| Surface | Role |
|---|---|
| API `/api/v1/billing/*` | read/write |
| Scraper saga | reserve/settle |
| Tests `wallet-*.test.mjs` | guard races |
