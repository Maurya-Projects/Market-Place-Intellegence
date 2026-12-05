// Edge-safe (jose only): imported by both route handlers and middleware.ts.
import { SignJWT, jwtVerify } from 'jose';

let cachedJwtSecret: Uint8Array | null = null;

/** Resolve on first use so `next build` can import routes without env present. */
function getJwtSecret(): Uint8Array {
  if (cachedJwtSecret) return cachedJwtSecret;
  const fromEnv = process.env.JWT_SECRET?.trim();
  if (fromEnv) {
    cachedJwtSecret = new TextEncoder().encode(fromEnv);
    return cachedJwtSecret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }
  // Local-only fallback so `next dev` works before .env is filled in.
  cachedJwtSecret = new TextEncoder().encode('marketpulse-dev-only-jwt-secret');
  return cachedJwtSecret;
}

export const TOKEN_COOKIE_NAME = 'marketpulse_session';
export const REFRESH_COOKIE_NAME = 'marketpulse_refresh';

export const ACCESS_TOKEN_TTL_SECONDS = 30 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 3600;

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: string;
  activeWorkspaceId: string;
}

type TokenType = 'access' | 'refresh';

function sign(payload: SessionPayload, tokenType: TokenType, ttlSeconds: number): Promise<string> {
  return new SignJWT({ ...payload, tokenType })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${ttlSeconds}s`)
    .sign(getJwtSecret());
}

async function verify(token: string, expected: TokenType): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (payload.tokenType !== expected) return null;
    return {
      userId: payload.userId as string,
      email: payload.email as string,
      name: payload.name as string,
      role: payload.role as string,
      activeWorkspaceId: payload.activeWorkspaceId as string,
    };
  } catch {
    return null;
  }
}

export const createSessionToken = (payload: SessionPayload) =>
  sign(payload, 'access', ACCESS_TOKEN_TTL_SECONDS);

// shortcut: stateless refresh token, so logout only clears the browser cookie and a stolen token
// works until it expires (disabled users are still blocked by getAuthContext). Upgrade: store a
// hashed, rotating refresh token per session in the DB (needs a migration) when revocation matters.
export const createRefreshToken = (payload: SessionPayload) =>
  sign(payload, 'refresh', REFRESH_TOKEN_TTL_SECONDS);

export const verifySessionToken = (token: string) => verify(token, 'access');

export const verifyRefreshToken = (token: string) => verify(token, 'refresh');

export const GOOGLE_PENDING_TTL_SECONDS = 10 * 60;

export interface GooglePendingIdentity {
  sub: string;
  email: string;
  name: string;
}

/** Verified Google identity, held until the person submits name and workspace. Not a session. */
export function createGooglePendingToken(identity: GooglePendingIdentity): Promise<string> {
  return new SignJWT({ ...identity, tokenType: 'google_pending' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${GOOGLE_PENDING_TTL_SECONDS}s`)
    .sign(getJwtSecret());
}

export async function verifyGooglePendingToken(token: string): Promise<GooglePendingIdentity | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (payload.tokenType !== 'google_pending') return null;
    if (typeof payload.sub !== 'string' || !payload.sub) return null;
    if (typeof payload.email !== 'string' || !payload.email) return null;
    if (typeof payload.name !== 'string') return null;
    return { sub: payload.sub, email: payload.email, name: payload.name };
  } catch {
    return null;
  }
}

/**
 * Valid access token -> its session. Otherwise a valid refresh token -> its session plus a
 * freshly minted access token the caller must store. Neither -> null.
 */
export async function resolveAuthSession(
  accessToken: string | undefined,
  refreshToken: string | undefined
): Promise<{ session: SessionPayload; newAccessToken?: string } | null> {
  if (accessToken) {
    const session = await verifySessionToken(accessToken);
    if (session) return { session };
  }
  if (refreshToken) {
    const session = await verifyRefreshToken(refreshToken);
    if (session) return { session, newAccessToken: await createSessionToken(session) };
  }
  return null;
}

const baseCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

export const accessCookieOptions = { ...baseCookie, maxAge: ACCESS_TOKEN_TTL_SECONDS };
export const refreshCookieOptions = { ...baseCookie, maxAge: REFRESH_TOKEN_TTL_SECONDS };

interface CookieSink {
  cookies: { set(name: string, value: string, options: typeof baseCookie & { maxAge: number }): unknown };
}

/** Issues the access + refresh pair on a response. Single place every login path uses. */
export async function setSessionCookies(res: CookieSink, payload: SessionPayload): Promise<void> {
  res.cookies.set(TOKEN_COOKIE_NAME, await createSessionToken(payload), accessCookieOptions);
  res.cookies.set(REFRESH_COOKIE_NAME, await createRefreshToken(payload), refreshCookieOptions);
}
