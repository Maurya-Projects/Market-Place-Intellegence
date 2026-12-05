# SleepyHug pricing logic (vesta `feature/pricing-sleepyhug`)

Read-only extract from WSL Ubuntu `/root/projects/vesta`, branch `feature/pricing-sleepyhug` (tracking `origin/feature/pricing-sleepyhug`). Tip at the time of this note: `5759990f1`. Base used for the diff: merge-base with `main`, `67778535479bd66fcfdbe9f3a90dbb5cae9a77ad`. That range is 21 commits and 93 files, about 17,300 insertions. Nothing on that branch was committed, checked out, or pushed from this work.

This file is the behavior contract. MarketPulse keeps its own shape (Next.js, Prisma, integer paise, wallet, scrape jobs). The rules below are what that branch actually does. Where this repo already did the same thing, the section says so. Where it did not, the section names the file that now holds the rule.

## 1. What the branch is

It is not a new app. It adds a workspace capability named Marketplace Intelligence inside the Vesta monorepo, aimed at the SleepyHug pricing workspace (`306bfc1b-8725-405e-8d0d-f8853a37b9b1`).

| Vesta piece | Role |
|---|---|
| `packages/vos-types/.../marketplaceIntelligenceWorkspaceCapability` | Domain types, validators, sync-due clock |
| `pluto/.../marketplaceIntelligenceWorkspaceCapability` | Persistence, scrape loop, HTTP, cron |
| `neptune/src/modules/marketplaceIntelligence` | Five screens: mapping, two grids, two trackers, settings |
| `fides` route config | Gateway paths under `/sub-system/pluto/marketplace-intelligence/*` |
| `pluto/scripts/workspace-utilities/bulkImportCompetitorMappings.ts` | CSV/JSON import of mappings |
| `knownCompetitorBrands.ts` (Neptune and Pluto copies) | ASIN/FSN → mattress brand |

Storage in Vesta is four user-defined-object templates (settings, mapping, sync run, price snapshot), not Prisma. Column ids for the SleepyHug workspace are hardcoded in `sleepyhugPricingMarketplaceIntelligenceUdoBindings.ts`. Other workspaces must have the same column shape in capability bindings or reads fail.

MarketPulse does not use that object layer. The same facts live on `Product`, `CompetitorMapping`, `Pincode`, `PriceSnapshot`, `ScrapeJob`, `ScrapeJobItem`, and `ScrapeSchedule`. Money stays in integer `*Minor` fields. Vesta stored rupee amounts as numbers.

`mictlantecuhtli/.../JdbcMigrationRepository.java` is in the diff (a large storage-layer change). It is not pricing behavior and was not copied.

## 2. Screens

Nested under the workspace, with no extra top bar:

| Route | Screen | Mode |
|---|---|---|
| competitor mapping | Create, edit, archive mappings. Bulk create. | |
| pricing grid | Latest snapshot matrix, one row per our SKU + our listing + channel | `pricing` |
| reviews and ratings grid | Same matrix, rating and review counts instead of price | `reviews` |
| pricing tracker | One SKU over a date range, price chart and KPIs | `pricing` |
| reviews tracker | Same history, rating and review chart | `reviews` |
| scrape settings | Pincodes, clock times, credit cap, concurrency, manual sync | |

Default tracker platform filter is Amazon. Default date range is the last 30 days. Sync-run list refetches every 5 seconds while any run has `finishedAt === null`.

Permissions, all requiring the capability to be enabled:

| Operation | Who |
|---|---|
| `read` | Settings, mappings, snapshots, runs |
| `manageMappings` | Create, bulk create, update |
| `manageSettings` | Upsert settings |
| `triggerSync` | Manual sync |

MarketPulse maps these onto existing roles: viewers read, editors change mappings and can start a fetch, settings stay on the schedule and pincode screens.

## 3. Channels and listing ids

Two channels only.

| Channel | Listing | Shape after trim + uppercase | Public URL |
|---|---|---|---|
| Amazon India | ASIN | exactly 10 letters or digits | `https://www.amazon.in/dp/{id}` |
| Flipkart | FSN | exactly 16 letters or digits | `https://www.flipkart.com/p/p/p?pid={id}` |

Create and update reject a row when either id fails that shape. The error text is "ASIN must be 10 letters or digits" or "FSN must be 16 letters or digits".

MarketPulse's scraper still accepts a Flipkart id of 8–24 characters so older rows keep working. `isValidListingIdentifier` in `src/lib/marketplace/pricing-rules.ts` is the strict SleepyHug check. `getMarketplaceUrl` in `src/lib/scraper/scrapingbee-adapter.ts` already builds the same URLs (it does not uppercase first; the rules module does).

Active-mapping uniqueness in Vesta is `(marketplace, competitorIdentifier)` among rows with status active. A second active row for the same competitor listing is rejected. Bulk create skips that key instead of failing the batch. Update to active checks the same key and ignores the row being edited. Archived rows do not hold the key.

MarketPulse uniqueness is `(workspaceId, ourProductId, competitorProductId)`. That is stricter on the pair and looser on "one competitor listing mapped twice to different SKUs". Do not collapse those two rules into one without a migration.

Vesta status values are UUIDs. MarketPulse uses short strings (`active`, `archived`). Do not store the Vesta UUIDs.

## 4. Settings

One active settings row per workspace. Upsert updates it, or creates it.

| Field | Rule |
|---|---|
| `isScrapingEnabled` | Cron skips when false. Manual sync does not look at this flag. |
| `maxCreditsPerRun` | Integer 1–100000. The loop stops before the next batch once `creditsUsed >= max`. Stopping early marks the run `partial`. |
| `pincodes` | Each matches `^[1-9]\d{5}$`. At most 50. Stored unique and sorted. Empty list skips the sync with reason `noPincodes`. |
| `scheduledTimes` | Each is `HH:mm` (`00:00`–`23:59`). At most 96. Stored unique and sorted. Empty means "use frequency" (section 5). |
| `scrapeConcurrency` | Integer 1–50. Batch size for `Promise.all`. |
| `syncFrequencyHours` | Integer 1–168. Used only when `scheduledTimes` is empty. |
| `timezone` | Any IANA zone `Intl` accepts. Default in the form is `Asia/Kolkata`. |

Form defaults when no row exists: scraping on, max credits 5000, pincode `122001`, time `09:00`, concurrency 4, frequency 24 hours, timezone `Asia/Kolkata`. Frequency chips: 6, 12, 24, 48, 168. Timezone chips: `Asia/Kolkata`, `Asia/Dubai`, `UTC`, `Europe/London`, `America/New_York`.

MarketPulse schedules are `6h` / `daily` / `weekly` plus `nextRunAt`, a monthly credit cap, and a pincode list. They do not store a list of clock times. `isMarketplaceSyncDue` is implemented for the clock rule and covered by the same cases as the Vesta unit test. The schedule runner still advances `nextRunAt`. Wiring clock times in would need a schema field; that was not added.

Job execution already batches with concurrency 50 (`job-runner.ts`), which is the Vesta maximum.

## 5. When a scheduled run is due

Cron fires every 15 minutes, catch-up behavior "run once", inside a distributed workflow lock. It loads every workspace whose marketplace-intelligence capability is enabled, in `workspace_id` order, and calls `triggerSync` with `respectSchedule: true`, `triggerSource: cron`, `waitForCompletion: true`, actor = system user. A failure on one workspace is logged and the loop continues.

`isMarketplaceSyncDue` (`src/lib/marketplace/pricing-rules.ts`):

1. No scheduled times.
   - Never started → due.
   - Otherwise due when `now - lastStarted >= syncFrequencyHours * 60min - 15min`. The 15 minutes is slack so a cron tick that lands a few seconds late still counts as the same day.
2. One or more scheduled times. Frequency is ignored.
   - Take the clock in `timezone` as minutes from midnight.
   - Bucket is `floor(minutes / 15) * 15` through the next 15 minutes, exclusive of the end.
   - Due only when some `HH:mm` falls inside that bucket.
   - If a run already started at or after that bucket's start instant, not due.
   - A start in the previous day's bucket does not block today. A second clock time the same day still runs, even if frequency is longer than the gap.

Checked cases (also in `tests/pricing-rules.test.mjs`, timezone `Asia/Kolkata`, so 09:00 IST is `03:30Z`):

| Last start | Now | Times | Frequency | Due |
|---|---|---|---|---|
| none | 03:30Z | none | 12 | yes |
| 02:30Z same day | 03:30Z | none | 12 | no (only 1h, need 11h45m) |
| 15:30:20Z previous day | 03:30:05Z next day | none | 12 | yes |
| none | 03:30Z | 09:00 | 24 | yes (inside 09:00–09:14) |
| none | 03:45Z | 09:00 | 24 | no |
| 03:30:20Z previous day | 03:30:05Z next day | 09:00 | 24 | yes |
| 03:30:10Z | 12:30:02Z same day | 09:00 and 18:00 | 12 | yes (18:00 window) |
| 03:30:10Z | 03:40Z | 09:00 | 24 | no (already started in this bucket) |
| 03:29:00Z | 03:30:01Z | 09:00 | 24 | yes (start was before the bucket) |

## 6. Trigger gates

Order inside `triggerSync`:

1. Capability enabled, else error.
2. No settings → skip `settingsMissing`. Message: "Save marketplace settings before syncing".
3. If `respectSchedule` and scraping is off → skip `disabled`. Message: "Scraping is turned off in settings". Manual sync passes `respectSchedule: false`, so it ignores the switch and the clock.
4. No pincodes → skip `noPincodes`. Message: "Add at least one pincode in settings". This applies to manual sync too.
5. If `respectSchedule`, compute due. Not due → skip `notDue`. Message: "The next scheduled sync is not due yet". A bad timezone throws.
6. If a run is still `running` and `now - startedAt >= 2 hours`, mark it `failed` with error "Run did not finish", keeping its counts. `isStaleRunningSync` encodes the 2 hour cut.
7. If a run is still `running` after that → skip `alreadyRunning`. Message: "A sync is already running".
8. Load active mappings, oldest first. If `mappingIds` is set, every id must be an active mapping or the call errors. `null` means all active mappings.
9. Insert a run: status running, counts zero, `startedAt` now, `triggeredBy` the actor.
10. Missing ScrapingBee key → finish the run as `failed` with "Scraping API key is missing", then return an error. Do not scrape.
11. `waitForCompletion: true` (cron) awaits the loop. `false` (manual HTTP) returns `{ syncRunId }` and scrapes in the background. Background failures are logged.

Skip reasons are returned as data from the port. The HTTP trigger turns a skip into a client-facing error using the messages above. Cron does not surface skips to a user.

MarketPulse equivalents today: schedule not found, no targets, monthly cap reached (pause + alert), insufficient wallet (pause + alert). It checks the cap before the job, using the quote, instead of stopping mid-loop. It does not leave a run `running` for two hours; job status is updated when the batch function returns. Failed targets are not billed (`create-scrape-job-saga` / wallet settle). That billing rule stays. Do not switch to Vesta's "count ScrapingBee `spb-cost` even on HTTP errors" without an explicit billing change. Vesta adds `spb-cost` into `creditsUsed` for both success and failed HTTP responses, and a timeout adds 0.

## 7. Work list

For each active mapping, for each pincode:

1. Enqueue the competitor listing.
2. Enqueue our listing only if `(marketplace, ourIdentifier, pincode)` was not already queued. Several competitors of one SKU share one scrape of our listing per pincode.

`expandSyncWorkItems` does this. The schedule runner already puts the own product on the target list once, then each active competitor when `targetMode` is `competitors`. `targetMode: own` scrapes only ours. Vesta has no such switch: a sync always includes both sides.

Batches are `scrapeConcurrency` wide. After each batch, one `fetchedAt` timestamp is used for every snapshot in the batch. A thrown error from insert fails the run. A per-listing scrape exception becomes a failed observation with credits 0, not a thrown run (`failedScrapeResult`).

Counters:

- `snapshotCount` increments for every observation, success or error.
- `successCount` when `error === null`.
- `errorCount` otherwise.
- `creditsUsed` sums observation credits.

Final status:

| Condition | Status |
|---|---|
| The loop throws | `failed`, error is the exception message, counts so far kept |
| Stopped for the credit cap, or `errorCount > 0` | `partial`, error null |
| Otherwise | `succeeded` |

`syncRunStatus` encodes that. Vesta rounds credits to an integer on finish.

## 8. Scrape and parse

Already in `src/lib/scraper/scrapingbee-adapter.ts`, including the SleepyHug Amazon fixture behavior. Do not fork a second client.

Shared:

- Amazon endpoint `https://app.scrapingbee.com/api/v1/amazon/product` with `domain=in`, `query={asin}`, `zip_code={pincode}`.
- Flipkart endpoint `https://app.scrapingbee.com/api/v1/` with `render_js=false` and the product URL. The pincode is not sent to ScrapingBee for Flipkart.
- Timeout 90s. Up to 3 attempts. Retry on timeout, network error, HTTP 429, and HTTP ≥ 500. Delay `1000ms * attempt`. Other HTTP errors stop.
- Credits from header `spb-cost` (non-numeric → 0).
- `elapsedSeconds` rounded to 2 decimals.

Amazon JSON (`parseAmazonResponse`). Reject the body when both title and selling price are missing (including invalid JSON).

| Field | Source |
|---|---|
| title | `title`, else `product_name`. Blank and `N/A` are null. |
| selling price | `price`, else `price_buybox`. Must be a finite number `> 0`. |
| MRP | `price_strikethrough`, else `price_initial`, else `list_price`, same positive rule. `0` is not an MRP. |
| discount | `discount_percentage` if finite. If price exists, MRP does not, and discount is in `(0, 100)`, MRP = `round(price / (1 - discount/100), 2)`. The SleepyHug fixture (`price` 11619, strikethrough 0, discount 52) therefore stores MRP `24206.25`. If price and MRP exist and discount does not, discount = `round((mrp - price) / mrp * 100, 1)` when MRP is higher, else 0. |
| brand | `brand`, else `manufacturer` |
| availability | `stock`, else `availability` |
| buy box | null until availability is known. Then true only when `buybox` is present, selling price is present, and availability lower-case contains `in stock` or `available`. |
| seller | `featured_merchant.name`, else first `buybox[].seller_name` |
| rating | `rating`, else `reviews_rating`, else `average_rating` |
| review count | `reviews_count`, else `number_of_reviews`, truncated to an integer |
| stars | `rating_stars_distribution`, else `reviews_stars`, else `star_rating_distribution`. Accepts an array of `{percentage\|percent, rating\|stars}` or a record of star → percent. Only stars 1–5 are kept. |
| delivery | Each item becomes `type + by`, trailing comma stripped from `by`. Joined with `"; "`. |
| offers | `coupon` text, null when blank |
| warranty | `warranty_and_support` only when it is a string |

MarketPulse's parser also reads overview, images, and product details. Keep those. They are a superset.

Flipkart HTML (`parseFlipkartHtml`) always returns an object (it does not return null):

- Title from the first `<h1>`, with a trailing `... more` removed, else a span whose class contains `title`, `B_NuH2`, or `VU-486`.
- Brand from a span whose class contains `mR208T`, `G6yM52`, or `brand`.
- Rating and review count from `(\d(?:\.\d)?)\s*(?:\||★)\s*([\d,]+)` on tag-stripped text.
- Seller from `Seller:` up to the line end, cut at `See other` and at the next `\d\.\d`.
- Seller rating from `(\d\.\d)\s*•\s*\d+\s*years?` or the number after `Seller:`.
- Delivery: `Delivery by {date}` or, if the text contains `Free Delivery`, the string `Free Delivery`.
- Warranty: `(\d+[\s-]*(?:years?|months?)\s*(?:limited\s*)?warranty...)`.
- Offers: `Bank offer: ...` or, if the text contains `No Cost EMI`, `No Cost EMI available`.
- Price from the first JSON-LD `Product` offer `price`. MRP from `for Rs. {n}` inside that product's description. Rating from `aggregateRating` when the regex missed it.
- If JSON-LD has no price, try `(\d+)%\s*₹?([\d,]+)\s*₹\s*([\d,]+)` as discount, MRP, price, else `₹\s*([\d,]+)\s*₹\s*([\d,]+)\s*(\d+)%` as price, MRP, discount.
- If discount is still null and both prices exist, same percentage formula as Amazon, one decimal.
- Availability is `In Stock` when a selling price was found, else null. Buy box is true when a selling price was found, else null. Flipkart does not fill star percentages.

A snapshot row stores `outcome = success` when `error` is null, else `error`. The listing id written into `competitorIdentifier` is whichever id was scraped, including our own id. That is how later queries tell our row from the competitor row: compare the id, do not assume the column only holds competitors.

## 9. Latest snapshot query

`getLatestSnapshots(asOfDate, channel, skuId)`:

1. Active mappings, optionally filtered by channel and sku.
2. Two reads of price snapshots for those mapping ids: any outcome, and success only.
3. SQL shape: `DISTINCT ON (mappingId, competitorIdentifier) ... ORDER BY mappingId, competitorIdentifier, fetchedAt DESC`, not deleted.
4. `asOfDate` empty: no date predicate. Value containing `T`: `fetchedAt <= that timestamp`. Date only (`YYYY-MM-DD`): the calendar date in `Asia/Kolkata` or in `UTC`. A row qualifies if either zone's date matches. That is deliberate, so a UTC-stored instant and an IST calendar day both hit.

Join back to the mapping:

- Competitor attempt/success: key `mappingId__competitorIdentifier`, else the bare competitor id, else the latest row for the mapping. If that row's listing id is actually our id, drop it (do not show our scrape in the competitor cell).
- Our success: key `mappingId__ourIdentifier`, else the bare our id, else the mapping's latest row only when its listing id is ours. If that row's listing id is the competitor id, drop it.

Each item is `{ mapping, latestAttempt, latestSuccess, ourLatestSuccess }`.

The pricing grid calls this with `asOfDate` set to the selected calendar day (default today, UTC date slice). It treats the day as having data when any of the three snapshot slots is non-null.

MarketPulse matrix loads the latest `PriceSnapshot` per product (optional pincode filter) and compares own vs competitor in paise. It does not yet apply the IST-or-UTC calendar-day predicate. History uses up to 50 snapshots ordered by `capturedAt`.

## 10. Matrix

Group key: `skuId + ourIdentifier + marketplace`. One row.

Our price, rating, and review count come only from `ourLatestSuccess` (or another mapping in the group that has it). They stay null when we have not scraped. They are never copied from a competitor. Title is our scraped title, else the first competitor success title, else the SKU.

Delta for a cell is `competitorSellingPrice - ourPrice` (rupees in Vesta). Negative means the competitor is cheaper. The cell text is `-₹{abs} cheaper`, `+₹{n} higher`, or `Matched`.

MarketPulse's matrix API uses the opposite sign on `priceDiffRupees`: `ourMinor - competitorMinor`, comment "positive = competitor is cheaper". Leave that response field alone. New code that speaks the Vesta delta uses `priceDelta` (competitor − ours).

### Brand column

`resolveCompetitorBrand`, used by the matrix and history APIs:

1. Non-empty `competitorBrand` on the mapping.
2. Scraped brand, unless it equals our brand (case-insensitive). A scrape that only echoed "SleepyHug" is not a competitor column.
3. Dictionary lookup on the competitor listing id, uppercased. The dictionary is `src/lib/marketplace/known-competitor-brands.ts` (the branch file, unchanged entries).
4. First keyword hit in `title + sku`, lowercased, in this order: Wakefit, Duroflex, Sleepwell, Wakeup / Wake up → Wakeup India, Sleepyhead, The Sleep Company / Sleep Company, Flo, Kurl-On / Kurlon → Kurl-On, Centuary, Emma, Springtek, Springwel, Livpure → Livpure Smart, Peps, Sunday, SleepyCat. `flo` is a substring, so it can match inside a longer token. That is the branch behavior.
5. First word of the scraped title if it has at least 3 characters and is not our brand.
6. Otherwise the competitor listing id.

A brand is a column only when that label is non-empty, is not a listing id, and is not our brand. `isListingIdentifierLabel` is true for empty text, for the competitor id, our id, or the SKU, and for any token matching `B0` plus 8 alphanumerics.

Several listings of one brand stack in one column. If two cells share a brand key, a cell that has a price replaces one that does not.

Our brand for the "don't use our name" check is the first `ourLatestSuccess.brand` in the payload. The matrix API passes `Product.brand`.

Top brands offered as a preset in the Vesta UI: Duroflex, Wakefit, Sleepwell, Sleepyhead, The Sleep Company, Livpure Smart, Springtek, Springwel, Wakeup India, Kurl-On, Flo, SleepyCat, Centuary, Nilkamal Sleep, Restofit.

### Filters

- Channel: all / amazon / flipkart, matched on the label.
- Search: SKU, our listing id, or any competitor listing id, case-insensitive.
- Brand multi-select. `null` means all brands. When a subset is selected and "hide rows with no selected competitor" is on (default on), drop rows whose competitor list does not include one of those brands.
- Price alert, pricing mode only:

| Status | Rule |
|---|---|
| `unavailable` | Our price is null, or no selected competitor has a price |
| `undercut` | Some selected competitor price is strictly below ours |
| `matched` | No undercut, and some competitor price equals ours |
| `lowest` | Every priced competitor is strictly above ours |

`classifyPriceAlert` implements this. Undercutters in the alert cell are sorted cheapest first. The label names the cheapest brand and the rupee gap, plus `(+N more)` when others also undercut.

Reviews mode shows rating and review count in the same columns instead of price and delta. It does not apply the price-alert filter.

### CSV

Grid export keeps rows that survived the filters. Columns follow the grid (SKU, channel, our id, our price or rating, then one column per displayed brand). Tracker export is scoped to the selected SKU and date range. File names use the selected date or `{sku}-{start}-to-{end}`.

## 11. Tracker KPIs

Pick the current mapping inside the SKU group (user choice, else the first). Snapshots for the SKU are filtered to `fetchedAt` date (first 10 chars) inside `[startDate, endDate]`.

- Competitor snapshot: first in-range row whose listing id is the competitor id, else the latest such row outside the range, else `latestSuccess`.
- Our snapshot: same for our listing id, else `ourLatestSuccess` on this mapping, else the same field on any mapping in the group that has a selling price.

Pricing cards:

- Competitor price, competitor discount.
- Our price. Our discount is the stored percent, or `round((mrp - price) / mrp * 100)` when both prices exist.
- Average of the latest competitor prices across the group (missing latest falls back to any snapshot with a price, then to the selected competitor price). Rounded to an integer.
- Delta vs that average: `average - ourPrice`.
- Delta vs the selected competitor: `competitorPrice - ourPrice`.

Reviews cards:

- Rating and review count for both sides.
- 5-star percent from the effective snapshot, else the first snapshot of that listing that has `star5Pct`.
- Critical percent = `star1 + star2` when both exist, else whichever one exists, else null. `criticalReviewPct`.

Chart (`buildDailySeries`):

- Walk every calendar day from start to end, UTC midnight, at most 365 days.
- If the range is empty or reversed, or no snapshot in range carries a price, rating, or review count, the series is empty (no flat zero line).
- For each day, the first snapshot seen for that side wins (input is newest-first in the UI, so that is the latest fetch that day).
- Our series reads price, rating, review count. Competitor series reads price, MRP, rating, review count.
- Point delta is competitor price minus our price, null if either price is missing.
- Days with no row still appear, with nulls, so the axis stays continuous.

## 12. HTTP surface (Vesta)

All POST, bearer token, header `X-Workspace-Id`. Gateway prefix `/sub-system/pluto`.

| Path | Body | Result |
|---|---|---|
| `/marketplace-intelligence/settings/get` | `{}` | settings or null |
| `/marketplace-intelligence/settings/upsert` | `{ settings }` | `{ id }` |
| `/marketplace-intelligence/mappings/create` | `{ mapping }` | `{ id }` |
| `/marketplace-intelligence/mappings/bulk-create` | `{ mappings }` | `{ count, ids }` of rows actually inserted |
| `/marketplace-intelligence/mappings/get` | filter `channel, id, skuId, status`, `limit` default 50 max 500, `offset` default 0 | rows, newest first |
| `/marketplace-intelligence/mappings/update` | `{ mapping }` including status | empty |
| `/marketplace-intelligence/snapshots/get` | filter `channel, fetchedFrom, fetchedTo, mappingId, outcome, pincode, skuId`, limit default 100 | newest `fetchedAt` first |
| `/marketplace-intelligence/snapshots/latest` | filter `asOfDate, channel, skuId` | latest-snapshot items. The client omits null and blank filter fields so the server is not given an empty string. |
| `/marketplace-intelligence/sync/trigger` | optional `mappingIds` | `{ syncRunId }` or a skip message |
| `/marketplace-intelligence/sync-runs/get` | filter `id, status`, limit default 20 | newest `startedAt` first |

MarketPulse already exposes the product equivalents under `/api/v1/products`, `/api/v1/competitor-mappings`, `/api/v1/pricing/matrix`, `/api/v1/pricing/history/:productId`, `/api/v1/scrape-jobs`, `/api/v1/schedules`. Responses stay `{ data, meta: { requestId } }`. This port does not add a second `/marketplace-intelligence` router.

## 13. Bulk import

`bulkImportCompetitorMappings.ts` (not run from this repo):

- Exactly one of `--dry-run` or `--commit`.
- Requires workspace id and a file. Default base URL `http://localhost:8560`.
- JSON array, or CSV with or without a header. Header detected when the first line contains `sku` or `channel`.
- CSV columns: `sku, channel, ourAsin, competitorAsin, optional brand`.
- Channel string containing `flipkart` → Flipkart, anything else → Amazon.
- Brand: column, else dictionary, else null.
- JSON accepts `skuId|sku`, `ourIdentifier|our_identifier|ourAsin`, `competitorIdentifier|competitor_identifier|compAsin`, `competitorBrand|brand`.
- Dry-run prints counts and writes nothing. Commit POSTs the whole array to bulk-create. Duplicates are skipped server-side.

MarketPulse bulk product import already exists (`/api/v1/products/bulk-import` and `tests/bulk-import-competitor-mapping.test.mjs`). It creates `Product` rows and `CompetitorMapping` rows. It does not call Pluto.

## 14. What was wired in this repo

| Rule | Where |
|---|---|
| Sync-due clock, stale-run cut, work-list shape, run status, credit-cap stop, strict listing shape, price alert, Vesta delta, critical stars, daily series, brand cascade | `src/lib/marketplace/pricing-rules.ts` |
| ASIN/FSN dictionary | `src/lib/marketplace/known-competitor-brands.ts` |
| Matrix and history brand labels use that cascade | `src/app/api/v1/pricing/matrix/route.ts`, `src/app/api/v1/pricing/history/[productId]/route.ts` |
| Amazon and Flipkart parse, URLs, 3 retries, concurrency helper | already `src/lib/scraper/scrapingbee-adapter.ts` |
| Own + competitor targets, cap before run, partial job when some items fail | already `src/lib/schedules/runner.ts`, `src/lib/scraper/job-runner.ts` |
| Same cases as the Vesta sync-due test, plus brand, alert, work list, series, clock gate, credit trim | `tests/pricing-rules.test.mjs`, `tests/schedules-runner.test.mjs` |
| Clock windows, manual run ignores the clock, empty pincode skip, per-run credit trim, stale running jobs | `src/lib/schedules/runner.ts`. Columns: `scheduledTimesJson`, `timezone`, `maxCreditsPerRun` |
| Stopped-early jobs finish as `partial` | `src/lib/scraper/job-runner.ts` reads `__stoppedEarly` |
| Matrix `priceAlert` (`undercut`, `lowest`, `matched`, `unavailable`) | `src/app/api/v1/pricing/matrix/route.ts` |
| History `series`, price delta, average competitor price, critical star percent | `src/app/api/v1/pricing/history/[productId]/route.ts` |
| Second active map of the same competitor listing is rejected or skipped | competitor-mappings POST and bulk import |

Not changed, on purpose:

- Automatic due-schedule runs are off (`SCHEDULE_AUTO_RUN` in `src/lib/schedules/runner.ts`). Run now on one schedule still fetches.
- No commit on `feature/pricing-sleepyhug`.
- Wallet still settles in integer credits and does not bill failed targets. A stale run releases the unused reservation and only settles items that already succeeded.
- Flipkart validation in the scraper stays 8–24 characters.
- `priceDiffRupees` on the matrix response keeps its existing sign.
- UDO template UUIDs, Fides route ids, and the Java migration repository were not copied.

## 15. Invariants to keep if you extend this

- Paise in the database. Convert to rupees only at the JSON edge, the way history already does (`sellingPriceMinor / 100`).
- A scrape of our listing must not be displayed as a competitor, and the reverse.
- Our price on a matrix row comes from our scrape, or it is empty.
- Duplicate active competitor listings are skipped on bulk insert, not double-billed.
- A failed target does not spend wallet credits.
- Scheduled ticks that are a few seconds late still count (15 minute slack, or the bucket rule).
- One run per bucket. A second clock time the same day is a new run.
- Capability or workspace scope: every query stays on `auth.workspace.id`.
