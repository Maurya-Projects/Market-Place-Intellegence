---
type: object
cluster: catalog
universe: live
status: verified
entity: prisma/schema.prisma
verified: 2026-12-06
commit: 394ddec
---

# Product (SKU)

Workspace-owned catalog SKU that competitor mappings and price snapshots hang off.

## Why this shape

Intelligence is per SKU inside a tenant. Products are the join root for mappings, snapshots, and reviews.

## Shape

- Prisma: `Product`, related `CompetitorMapping`, `PriceSnapshot`, `CustomerReview`
- API: `src/app/api/v1/products/*`, bulk-import
- Validation: `productCreateBodySchema` / `productPatchBodySchema`

Citations: `prisma/schema.prisma` `model Product`, `src/lib/validation/schemas.ts` product schemas

## Connected to

- **owns:** SKU attributes
- **owned-by:** products API / dashboard
- **joins:** [competitor-mapping](competitor-mapping.md), scrape targets
- **looks-like-but-is-not:** marketplace listing HTML (provider-side)

## If you change this

- **Hits:** bulk import, matrix/intelligence views, competitor mappings, exports
- **Does not hit:** Razorpay webhook verification

## Surfaces

| Surface | Role |
|---|---|
| Products API | CRUD |
| Dashboard products/intelligence | read |
