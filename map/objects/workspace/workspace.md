---
type: object
cluster: workspace
universe: live
status: verified
entity: prisma/schema.prisma
verified: 2026-12-06
commit: 394ddec
---

# Workspace

Tenant boundary. Almost every query scopes by `workspaceId` from auth context.

## Why this shape

Multi-tenant SaaS: memberships bind users to workspaces; switching workspace re-issues session claims.

## Shape

- Prisma: `Workspace`, `WorkspaceMember`, `User`
- API: `src/app/api/v1/workspaces/*`, `team/*`
- Switch route updates session cookies

Citations: `prisma/schema.prisma` `model Workspace`, `src/app/api/v1/workspaces/switch/route.ts`

## Connected to

- **owns:** tenant root
- **owned-by:** signup / Google complete / workspace create
- **joins:** [auth-context](../auth/auth-context.md), [wallet](../billing/wallet.md), [product](../catalog/product.md)
- **looks-like-but-is-not:** platform-level admin scope

## If you change this

- **Hits:** every tenant-scoped table and route, team RBAC, billing wallet row
- **Does not hit:** ScrapingBee HTML selectors in isolation

## Surfaces

| Surface | Role |
|---|---|
| Workspaces/team API | CRUD/switch; owner DELETE `/api/v1/workspaces/[id]` |
| Auth context | resolve active |
