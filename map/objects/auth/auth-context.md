---
type: object
cluster: auth
universe: live
status: verified
entity: src/lib/auth.ts
verified: 2026-12-06
commit: 394ddec
---

# Auth context

`getAuthContext(req?)` resolves the current user, active workspace, and membership for a request.

## Why this shape

One gate for tenant isolation: routes take `auth.workspace.id` and role checks instead of trusting client-supplied workspace IDs.

## Shape

- Bearer header or session cookie → `verifySessionToken`
- Loads user + membership + workspace from Prisma
- Returns `null` when unauthenticated or disabled

Citations: `src/lib/auth.ts:33`, `prompt.md` tenant-isolation rule

## Connected to

- **owns:** request-scoped auth bag
- **owned-by:** almost all `/api/v1/*` routes
- **joins:** [session](session.md), [permissions](permissions.md), [workspace](../workspace/workspace.md)
- **looks-like-but-is-not:** platform admin checks (`roleAllows(..., 'platform_admin')`)

## If you change this

- **Hits:** every authenticated API route, dashboard server usage of session
- **Does not hit:** scraper provider adapters, Prisma migration files

## Surfaces

| Surface | Role |
|---|---|
| API | reads |
| UI server components | may read via cookies helper |
