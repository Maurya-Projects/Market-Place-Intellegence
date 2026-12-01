# Overall UI Insights Views & Navigation Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (inline execution chosen after user approval) with TDD and verification-before-completion.

**Goal:** Add real-data overall portfolio insights views (Price Position, Competitor Brand Leaderboard, Marketplace Rollup, Regional Pincode Comparison, Review Pulse, Action Center / Reviews in sidebar) and remove all `Live` / `50x` navigation/chrome hype.

**Architecture:** Extract pure deterministic portfolio aggregation logic into `src/lib/insights/portfolio.ts` tested first via Node test runner, expose it through tenant-isolated `GET /api/v1/insights/overview`, clean `AppShell.tsx` and `fetch/page.tsx` badges/copy, and render multi-view insights in Overview (`/dashboard`), Price Matrix (`/dashboard/matrix`), SKU Deep Dive (`SkuIntelligenceView.tsx`), and Review Intelligence (`/dashboard/reviews`).

**Tech Stack:** Next.js 15 App Router, TypeScript, Prisma (PostgreSQL), `@atlaskit/*` + MarketPulse `--mp-*` CSS tokens, `node --test`.

## Global Constraints
- Tenant isolation: every backend query filters strictly by `auth.workspace.id`.
- Money in minor units (paise, integers); integer arithmetic only for price comparisons.
- Zero fabricated live metrics: empty/unfetched states render honest empty states cleanly.
- No `Live` or `50x` hype in sidebar navigation, sidebar footer, or fetch header chrome.
- Reuse `@/components/ui` (`Badge`, `Select`, `DataTable`, `Button`, `@/components/ui/icons`) and `.mp-*` tokens.

## Review Focus
- Empty workspace (0 products, 0 snapshots, 0 reviews, 0 pincodes) produces zero `NaN`/`Infinity` and renders guided onboarding empty states.
- `own` products with `sellingPriceMinor === 0` or missing competitor snapshots fall into `noComparisonCount` cleanly without division-by-zero.
- `priceDiff` parity band (`±2%`) vs strictly winning/undercut does not misclassify minor rounding differences as undercuts.
- `stale` vs `fresh` snapshot classification handles missing `capturedAt` or `capturedAt` >= 24h accurately.
- Cross-pincode spread correctly ignores pincodes with no snapshot for that SKU (`null`), rather than treating `null` as `₹0`.

---

### Task 1: Pure Portfolio Insights Aggregator (TDD)
- Create: `tests/portfolio-insights.test.mjs`, `src/lib/insights/portfolio.ts`
- Interfaces: `buildPortfolioInsights(input: PortfolioInsightsInput): PortfolioInsightsResult`
- Verify RED -> implement minimal clean aggregator -> Verify GREEN.

### Task 2: Tenant-Isolated Insights API Route & Guardrail Test
- Create: `src/app/api/v1/insights/overview/route.ts`
- Test: extend `tests/api-guardrails.test.mjs` for auth + `workspaceId` scoping on `insights/overview/route.ts`.

### Task 3: Navigation & `Live` / `50x` Chrome Cleanup
- Modify: `src/components/dashboard/AppShell.tsx`, `src/app/dashboard/fetch/page.tsx`
- Expose `Action Center` (`/dashboard/actions`) and `Reviews` (`/dashboard/reviews`) in sidebar `Intelligence`.
- Remove `Live` footer badge/wording in `AppShell.tsx`, `Live Connected • 50x Batch` & `50x Concurrency` in `fetch/page.tsx`, and guard against regressions in `tests/api-guardrails.test.mjs` / UI navigation check.

### Task 4: Multi-View Insights Pages (Overview, Matrix Pincode & Filter Views, SKU Customer Reviews, Reviews Hub)
- Modify: `src/app/dashboard/page.tsx` (real portfolio KPIs + tabbed Overall Insights: Portfolio & Channels, Competitor Brands, Regional Pincodes, Review Pulse; remove hardcoded `DynamicFeatureShowcase` from dashboard Overview).
- Modify: `src/app/dashboard/matrix/page.tsx` (add `Pincode Comparison` tab + search/status filters on Matrix).
- Modify: `src/components/dashboard/SkuIntelligenceView.tsx` (add `Customer Reviews` 3rd tab).
- Modify: `src/app/dashboard/reviews/page.tsx` (add SKU filter, star filter, and CSV export).

### Task 5: Full Verification
- Run `pnpm exec tsc --noEmit`, `pnpm test` (individual/serialized if DB pool contended, plus full suite), and `pnpm build`.
