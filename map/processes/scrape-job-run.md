---
type: process
status: verified
consumes:
  - ../objects/scraper/quote.md
  - ../objects/billing/wallet.md
  - ../objects/catalog/competitor-mapping.md
produces:
  - ../objects/scraper/scrape-job.md
verified: 2026-12-06
commit: 394ddec
---

# Scrape job run

Approve a quote, reserve credits, fetch marketplace targets, settle usage, then evaluate alert rules.

## Input → Movement → Output

Executed quote + auth in → reserved credits + job/items → snapshots/reviews + settled wallet + optional alerts.

## Why this shape

Billing and persistence must compensate together (saga). Failed targets release unused reservation so users are not billed for misses.

## Steps

1. Load/validate quote — `CreateScrapeJobSaga` `src/lib/saga/create-scrape-job-saga.ts:24`
2. `atomicReserveCredits` then persist job/items; compensate on failure — same saga
3. `executeScrapeJobAsync` marks running and calls provider adapter — `src/lib/scraper/job-runner.ts:31`
4. `atomicSettleAndRelease` for actual usage — wallet + job-runner
5. `evaluateRulesForWorkspace` for actions/alerts — `src/lib/actions/rules-engine.ts`

## If you change this

- **Hits:** schedules runner, quote API, jobs dashboard, credit ledger
- **Does not hit:** Google OAuth pending token TTL alone

## Surfaces

| Surface | Role |
|---|---|
| scrape-jobs API | create/cancel |
| schedules | re-enter |
| Background | execute |

## See

- Objects: [quote](../objects/scraper/quote.md), [scrape-job](../objects/scraper/scrape-job.md), [wallet](../objects/billing/wallet.md)
