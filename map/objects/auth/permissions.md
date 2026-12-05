---
type: object
cluster: auth
universe: live
status: verified
entity: src/lib/permissions.ts
verified: 2026-12-06
commit: 394ddec
---

# Workspace permissions

RBAC map from `WorkspaceRole` → `Permission` strings used by API routes.

## Why this shape

Permissions are capability strings (`run_scrapes`, `manage_billing`, …) so route checks stay stable when role names shift.

## Shape

- Roles: `owner` | `admin` | `editor` | `viewer`
- `hasPermission(role, permission)`, `normalizeRole`, platform helpers

Citations: `src/lib/permissions.ts:3`, `src/lib/permissions.ts:14`

## Connected to

- **owns:** permission matrix
- **owned-by:** team + workspace API routes
- **joins:** [auth-context](auth-context.md)
- **looks-like-but-is-not:** `User.role` platform admin flag

## If you change this

- **Hits:** invite/role patch routes, any `hasPermission(...)` call site
- **Does not hit:** credit ledger schema, scraper HTML parsing

## Surfaces

| Surface | Role |
|---|---|
| API | enforce |
| Dashboard | may mirror for UX only — server still enforces |
