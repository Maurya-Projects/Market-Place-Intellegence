# Missing Features, Live Scraper Strictness, & Brand Anonymization Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans with TDD (`test-driven-development`) and `verification-before-completion`.

**Goal:** Implement all missing/incomplete features promised on the homepage, enforce strict live scraping without silent mock fallback, align billing/expiry policies per user direction, support `.xlsx` import/export, add real review theme mining, and replace all real brands/ASINs in showcases/samples with synthetic placeholders.

**Architecture:** Extend `prisma/schema.prisma` cleanly with additive columns on `PriceSnapshot`, `CustomerReview`, `Quote`, and `ScrapeJob` plus a new RLS-protected `ScrapeSchedule` table; enforce strict ScrapingBee execution (fail + refund on missing key, Flipkart `country_code=in`, no synthetic reviews); update quote/wallet math (`2×` review cost, non-expiring purchased packs); add server-side Excel (`exceljs`) import/export and review theme mining; build `/dashboard/schedules`; and scrub real brands/ASINs across UI showcases and seeds.

**Tech Stack:** Next.js 15 App Router, Prisma ORM + Supabase PostgreSQL (RLS), `exceljs`, Zod, `@atlaskit/*` + `--mp-*` tokens, `node --test`.

## Global Constraints
- Tenant isolation: every new query/route filters strictly by `auth.workspace.id`.
- Financial safety: purchased packs (`entryType: 'purchase'`) never expire; only `promotional_grant` and `subscription_grant` expire after 30 days; integer paise/credits math only.
- True 2× review pricing: `AMAZON_IN` `5 cr -> 10 cr`, `FLIPKART` `1 cr -> 2 cr` when `includeReviews` is enabled.
- Live scraper strictness: never fall back silently to simulated random prices or synthetic reviews when `SCRAPINGBEE_API_KEY` is missing or provider returns empty reviews.
- RLS requirement: any new PostgreSQL table (`ScrapeSchedule`) MUST enable `ROW LEVEL SECURITY` in its migration SQL.

---

### Task 1: Schema Migration & RLS
- Modify `prisma/schema.prisma`: add `ScrapeSchedule` model + extended `PriceSnapshot` (`deliveryDetails`, `sellerRating`, `isPrime`, `starDistributionJson`, `warrantyDetails`, `description`), `CustomerReview` (`reviewerName`, `helpfulVotes`, `reviewImagesJson`), `Quote`/`ScrapeJob` (`includeReviews`, `selectedAttributesJson`).
- Create migration SQL in `prisma/migrations/20261201123500_schedules_and_full_attributes/migration.sql` with `ALTER TABLE "public"."ScrapeSchedule" ENABLE ROW LEVEL SECURITY;` and apply with `prisma migrate deploy` + `prisma generate`.

### Task 2: Strict Live Scraper, 2× Review Pricing & Purchased Pack Non-Expiry (TDD)
- Tests first:
  - `tests/scrapingbee-adapter.test.mjs`: fail cleanly when `SCRAPINGBEE_API_KEY` missing (no simulator fallback), return `undefined` (no synthetic reviews) when reviews absent, preserve `author`/`helpfulVotes`/`images`, send `country_code=in` for Flipkart.
  - `tests/wallet-and-flow.test.mjs` / new `tests/pricing-and-expiry.test.mjs`: `includeReviews: true` quotes `10 cr` Amazon / `2 cr` Flipkart (`2×`), `checkAndExpireCredits` expires old `promotional_grant` / `subscription_grant` and NEVER expires `purchase`.
- Implement in `src/lib/scraper/scrapingbee-adapter.ts`, `src/lib/scraper/job-runner.ts`, `src/lib/saga/create-scrape-job-saga.ts`, `src/lib/quotes/quote-engine.ts`, `src/app/api/v1/products/route.ts`, `src/lib/billing/wallet.ts`.
- Persist all parsed fields (`deliveryDetails`, `sellerRating`, `isPrime`, `starDistributionJson`, `warrantyDetails`, `description`, `reviewerName`, `helpfulVotes`, `reviewImagesJson`) and respect `job.includeReviews` + `selectedAttributesJson`.

### Task 3: Scheduled Jobs Engine, APIs & UI (`/dashboard/schedules`) (TDD)
- Pure helper + runner `src/lib/schedules/runner.ts` (`computeNextRunAt`, `runScheduleNow`, `runDueSchedules`), pausing schedule & alerting on insufficient credits or monthly cap exceeded (never negative balance).
- Routes: `/api/v1/schedules`, `/api/v1/schedules/[id]`, `/api/v1/schedules/[id]/run`, `/api/v1/schedules/run-due`.
- UI: `/dashboard/schedules/page.tsx` + `Schedules` link in `AppShell.tsx` under `Data & Scraping`.

### Task 4: Review Defect Theme Mining & `.xlsx` Excel Import/Export (TDD)
- Pure helper `src/lib/reviews/themes.ts` + tests in `tests/review-themes-and-xlsx.test.mjs` extracting recurring themes/defect counts from real reviews.
- Install `exceljs` + build server helper `src/lib/exports/xlsx.ts`.
- Update `POST /api/v1/exports` (`format: 'csv' | 'xlsx'`), `GET/POST /api/v1/products/bulk-import` (`.xlsx` template download & `.xlsx` upload parsing), `/dashboard/products`, `/dashboard/matrix`, `/dashboard/reviews`, and `SkuIntelligenceView.tsx` (surface `reviewerName`, `helpfulVotes`, `themes`, `deliveryDetails`, `isPrime`, `warrantyDetails`, `description`).

### Task 5: Homepage Alignment & Brand/ASIN Anonymization
- Update `src/app/page.tsx` calculator/pricing (`10 cr Amazon / 2 cr Flipkart`, `2×` copy match), `src/app/dashboard/billing/page.tsx` (purchased credits never expire; promo/subscription 30-day validity), `src/app/dashboard/products/page.tsx` & `src/app/dashboard/fetch/page.tsx` (2× credit copy).
- Replace all real brand names, real ASINs/FSNs, and real seller names in `DynamicFeatureShowcase.tsx`, `SkuIntelligenceView.tsx`, `products/page.tsx`, `AppShell.tsx`, `src/lib/scraper/adapter.ts`, and `prisma/seed.js` with random/fictional sample names, prices, and IDs.

### Task 6: Verification
- `pnpm exec tsc --noEmit`
- `pnpm test:db` (`scripts/db-smoke-test.mjs` + `scripts/check-schema-types.mjs`)
- Full serialized test suite (`--test-concurrency=1`)
- `pnpm build`
