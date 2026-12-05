---
type: object
cluster: scraper
universe: live
status: verified
entity: src/lib/quotes/quote-engine.ts
verified: 2026-12-06
commit: 394ddec
---

# Quote

Priced line-item plan for a scrape before credits are reserved; expires and can execute once.

## Why this shape

Users approve cost before the saga reserves wallet credits. Line items JSON is validated again at job create.

## Shape

- Prisma: `Quote`
- Engine: `src/lib/quotes/quote-engine.ts`
- Routes: `src/app/api/v1/quotes/*`

Citations: `src/lib/quotes/quote-engine.ts`, `src/lib/saga/create-scrape-job-saga.ts:24`

## Connected to

- **owns:** priced line items + expiry
- **owned-by:** quote scrape API
- **joins:** [scrape-job](scrape-job.md), [wallet](../billing/wallet.md)
- **looks-like-but-is-not:** Razorpay `Order`

## If you change this

- **Hits:** job create saga, credit quote UX, rate tables
- **Does not hit:** team invite flow

## Surfaces

| Surface | Role |
|---|---|
| Quotes API | write/read |
| Fetch dashboard | display |
