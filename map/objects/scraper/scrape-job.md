---
type: object
cluster: scraper
universe: live
status: verified
entity: src/lib/scraper/job-runner.ts
verified: 2026-12-06
commit: 394ddec
---

# Scrape job

Queued marketplace fetch: reserve credits, run provider targets, settle usage, emit alerts/actions.

## Why this shape

Provider calls are side-effectful and billable. Saga create + async execute separates “accepted job” from “bytes fetched,” and failed targets must not consume reserved credits permanently.

## Shape

- Prisma: `ScrapeJob`, `ScrapeJobItem`, `ProviderAttempt`
- Create: `CreateScrapeJobSaga` → `createAndQueueScrapeJob`
- Execute: `executeScrapeJobAsync` + adapter (`scrapingbee-adapter`)
- Schedules re-enter via `src/lib/schedules/runner.ts`

Citations: `src/lib/scraper/job-runner.ts:18`, `src/lib/saga/create-scrape-job-saga.ts:16`, `prisma/schema.prisma` `ScrapeJob`

## Connected to

- **owns:** job + item rows, provider attempts
- **owned-by:** scrape-jobs API, schedules
- **joins:** [quote](quote.md), [wallet](../billing/wallet.md)
- **looks-like-but-is-not:** one-off quote scrape preview endpoints

## If you change this

- **Hits:** billing reserve/settle, quote status, alerts/rules engine, schedules runner
- **Does not hit:** Google OAuth, Atlaskit theme tokens

## Surfaces

| Surface | Role |
|---|---|
| `/api/v1/scrape-jobs` | create/list/cancel |
| Background runner | execute |
| Dashboard jobs/fetch | trigger/read |
