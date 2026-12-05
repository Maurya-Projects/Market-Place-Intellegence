---
type: process
status: verified
consumes:
  - ../objects/auth/session.md
  - ../objects/workspace/workspace.md
produces:
  - ../objects/auth/auth-context.md
verified: 2026-12-06
commit: 394ddec
---

# Login

Establish a session cookie (email/password or Google) so later requests resolve auth context.

## Input → Movement → Output

Credentials or Google OAuth code in → verify user/membership → `SessionPayload` cookies out.

## Why this shape

Auth must be enforceable on every API call without trusting client workspace ids.

## Steps

1. Validate body (`loginBodySchema` / Google pending+complete) — `src/lib/validation/schemas.ts`
2. Verify password or Google identity — `src/lib/auth.ts`, `src/lib/google-oauth.ts`
3. Issue cookies — `setSessionCookies` in `src/lib/auth-tokens.ts`
4. Later requests call `getAuthContext` — `src/lib/auth.ts:33`

## If you change this

- **Hits:** signup, Google callback/complete, logout, `/auth/me`, workspace switch
- **Does not hit:** credit reserve math

## Surfaces

| Surface | Role |
|---|---|
| `/api/v1/auth/*` | write |
| Login/signup pages | trigger |

## See

- Objects: [session](../objects/auth/session.md), [auth-context](../objects/auth/auth-context.md)
