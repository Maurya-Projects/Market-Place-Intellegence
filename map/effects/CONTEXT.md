# Change-impact index

If you are changing X, open these cards before editing. Fix the card if it disagrees with code.

| Changing | Open first | Also open |
|---|---|---|
| Session cookies / JWT claims | [session](../objects/auth/session.md) | [login](../processes/login.md), [auth-context](../objects/auth/auth-context.md) |
| `getAuthContext` / tenant gate | [auth-context](../objects/auth/auth-context.md) | [workspace](../objects/workspace/workspace.md), [permissions](../objects/auth/permissions.md) |
| Role → permission matrix | [permissions](../objects/auth/permissions.md) | team API routes |
| Wallet reserve/settle/expire | [wallet](../objects/billing/wallet.md) | [scrape-job-run](../processes/scrape-job-run.md), wallet tests |
| Razorpay / checkout | [order-payment](../objects/billing/order-payment.md) | [checkout](../processes/checkout.md) |
| Quote pricing / line items | [quote](../objects/scraper/quote.md) | [scrape-job](../objects/scraper/scrape-job.md) |
| Job runner / provider adapter | [scrape-job](../objects/scraper/scrape-job.md) | [scrape-job-run](../processes/scrape-job-run.md), [wallet](../objects/billing/wallet.md) |
| Product fields / bulk import | [product](../objects/catalog/product.md) | [competitor-mapping](../objects/catalog/competitor-mapping.md) |
| Competitor URLs / ASIN maps | [competitor-mapping](../objects/catalog/competitor-mapping.md) | [quote](../objects/scraper/quote.md) |
| Workspace create/switch | [workspace](../objects/workspace/workspace.md) | [session](../objects/auth/session.md) |

## Outside consumers (ask owner if changing paths)

Absolute paths into this repo may be hardcoded by Render (`render.yaml`), cron hitting `/api/v1/schedules/run-due`, OAuth redirect URIs, and ScrapingBee account config. Nothing in-tree lists them completely — confirm before renames.
