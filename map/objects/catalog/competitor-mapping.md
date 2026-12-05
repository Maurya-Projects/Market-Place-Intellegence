---
type: object
cluster: catalog
universe: live
status: verified
entity: prisma/schema.prisma
verified: 2026-12-06
commit: 394ddec
---

# Competitor mapping

Links a workspace product to an external marketplace URL/ASIN-style target for scraping.

## Why this shape

One SKU can track many marketplace listings; mappings are the scrape targets, not the product itself.

## Shape

- Prisma: `CompetitorMapping`
- API: `src/app/api/v1/competitor-mappings/*`
- Also created via bulk import path

Citations: `prisma/schema.prisma` `model CompetitorMapping`, `tests/bulk-import-competitor-mapping.test.mjs`

## Connected to

- **owns:** external target identity
- **owned-by:** catalog editors
- **joins:** [product](product.md), [scrape-job](../scraper/scrape-job.md)
- **looks-like-but-is-not:** `Pincode` (delivery constraint, not a listing)

## If you change this

- **Hits:** quote line items, scrape job items, matrix columns
- **Does not hit:** session cookie format

## Surfaces

| Surface | Role |
|---|---|
| Competitor-mappings API | CRUD |
| Bulk import | write |
