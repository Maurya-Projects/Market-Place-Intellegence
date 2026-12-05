---
type: object
cluster: auth
universe: live
status: verified
entity: src/lib/auth-tokens.ts
verified: 2026-12-06
commit: 394ddec
---

# Session tokens

Cookie/JWT session for MarketPulse users (`marketpulse_session` / `marketpulse_refresh`).

## Why this shape

Short-lived access + longer refresh keeps API auth off the client while still allowing silent renew. Pending Google identity is a separate short-lived token so OAuth can complete without creating a user mid-callback.

## Shape

- `SessionPayload` — user/workspace claims in the JWT
- `createSessionToken` / `verifySessionToken` / `createRefreshToken`
- Cookie helpers: `setSessionCookies`, `accessCookieOptions`, `refreshCookieOptions`
- Google pending: `createGooglePendingToken` / `verifyGooglePendingToken`

Citations: `src/lib/auth-tokens.ts:22`, `src/lib/auth-tokens.ts:62`, `src/lib/auth.ts:26`

## Connected to

- **owns:** cookie names, TTLs
- **owned-by:** auth routes under `src/app/api/v1/auth/`
- **joins:** [auth-context](auth-context.md)
- **looks-like-but-is-not:** Supabase Auth session (not used for app session)

## If you change this

- **Hits:** login/logout/me/Google routes, middleware that reads cookies, every `getAuthContext` caller
- **Does not hit:** wallet credit math, Prisma `User` password hashing details beyond verify

## Surfaces

| Surface | Role |
|---|---|
| API routes | issue / verify |
| Browser cookies | store |
| Agents | read this card + cited files only |
