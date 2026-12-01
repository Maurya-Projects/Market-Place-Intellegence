import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';
import {
  GOOGLE_AUTH_ERRORS,
  googleAuthErrorMessage,
  type GoogleAuthErrorCode,
} from './google-auth-errors';

export { googleAuthErrorMessage };

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

export const GOOGLE_STATE_COOKIE = 'mp_google_state';
export const GOOGLE_VERIFIER_COOKIE = 'mp_google_verifier';
export const GOOGLE_NONCE_COOKIE = 'mp_google_nonce';
export const GOOGLE_FROM_COOKIE = 'mp_google_from';
export const GOOGLE_PENDING_COOKIE = 'mp_google_pending';

export class GoogleAuthError extends Error {
  code: GoogleAuthErrorCode;

  constructor(code: GoogleAuthErrorCode) {
    super(GOOGLE_AUTH_ERRORS[code]);
    this.name = 'GoogleAuthError';
    this.code = code;
  }
}

export type GoogleIdentity = {
  sub: string;
  email: string;
  name: string;
  emailVerified: true;
};

type GoogleClaims = {
  iss?: unknown;
  aud?: unknown;
  sub?: unknown;
  email?: unknown;
  email_verified?: unknown;
  name?: unknown;
  nonce?: unknown;
};

export function pkceChallenge(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url');
}

export function randomOAuthSecret(): string {
  return randomBytes(32).toString('base64url');
}

export function oauthStateMatches(expected: string | undefined, actual: string | null): boolean {
  if (!expected || !actual) return false;
  const left = Buffer.from(expected);
  const right = Buffer.from(actual);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function safeOAuthReturnPath(from: string | null): '/login' | '/signup' {
  return from === 'signup' ? '/signup' : '/login';
}

/** Existing Google users go to the dashboard. A new identity must fill details on /signup first. */
export function googleNewUserPath(action: 'login' | 'link' | 'create'): '/dashboard' | '/signup' {
  return action === 'create' ? '/signup' : '/dashboard';
}

function isLoopbackOrigin(origin: string): boolean {
  try {
    const host = new URL(origin).hostname;
    return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  } catch {
    return false;
  }
}

/** Behind a proxy (Render, Cloudflare) `next start` sees localhost; the public host is only in the forwarded headers. */
export function publicRequestOrigin(headers: Headers, fallback: string): string {
  const first = (name: string) => headers.get(name)?.split(',')[0]?.trim().toLowerCase() || '';
  const host = first('x-forwarded-host') || first('host');
  if (!/^[a-z0-9.-]+(:\d{1,5})?$/.test(host)) return fallback;
  const forwardedProto = first('x-forwarded-proto');
  const proto = forwardedProto === 'https' || forwardedProto === 'http'
    ? forwardedProto
    : new URL(fallback).protocol.replace(':', '');
  return `${proto}://${host}`;
}

const isHttpUrl = (v: string | undefined): v is string => !!v && /^https?:\/\//i.test(v);

export function resolveAppOrigin(configured: string | undefined, requestOrigin: string, platformUrl?: string): string {
  const value = configured?.trim().replace(/\/$/, '');
  const request = requestOrigin.replace(/\/$/, '');
  const platform = platformUrl?.trim().replace(/\/$/, '');
  if (isHttpUrl(value) && !isLoopbackOrigin(value)) return value;
  // Render sets RENDER_EXTERNAL_URL to the public address. A localhost app URL must not win on a deployed host.
  if (isHttpUrl(platform)) return platform;
  if (isHttpUrl(value) && isLoopbackOrigin(value) && !isLoopbackOrigin(request)) return request;
  if (isHttpUrl(value)) return value;
  return request;
}

export function readGoogleConfig(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export function oauthCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/api/v1/auth/google',
    maxAge: 10 * 60,
  };
}

export function googleAuthorizeUrl(input: {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
  nonce: string;
}): string {
  const url = new URL(GOOGLE_AUTH_URL);
  url.searchParams.set('client_id', input.clientId);
  url.searchParams.set('redirect_uri', input.redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('state', input.state);
  url.searchParams.set('nonce', input.nonce);
  url.searchParams.set('code_challenge', input.codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('prompt', 'select_account');
  return url.toString();
}

function audienceMatches(aud: unknown, clientId: string): boolean {
  if (typeof aud === 'string') return aud === clientId;
  return Array.isArray(aud) && aud.includes(clientId);
}

export function assertGoogleIdentity(payload: GoogleClaims, clientId: string): GoogleIdentity {
  const issOk = payload.iss === 'https://accounts.google.com' || payload.iss === 'accounts.google.com';
  if (!issOk || !audienceMatches(payload.aud, clientId) || typeof payload.sub !== 'string' || !payload.sub) {
    throw new GoogleAuthError('google_token');
  }

  if (payload.email_verified !== true || typeof payload.email !== 'string') {
    throw new GoogleAuthError('google_email');
  }

  const email = payload.email.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new GoogleAuthError('google_email');
  }

  const givenName = typeof payload.name === 'string' ? payload.name.trim() : '';
  const name = (givenName || email.split('@')[0] || 'Google user').slice(0, 80);

  return { sub: payload.sub, email, name, emailVerified: true };
}

export async function exchangeGoogleCode(input: {
  code: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  codeVerifier: string;
}): Promise<string> {
  const body = new URLSearchParams({
    code: input.code,
    client_id: input.clientId,
    client_secret: input.clientSecret,
    redirect_uri: input.redirectUri,
    grant_type: 'authorization_code',
    code_verifier: input.codeVerifier,
  });

  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  if (!res.ok) throw new GoogleAuthError('google_token');

  const json = (await res.json()) as { id_token?: unknown };
  if (typeof json.id_token !== 'string' || !json.id_token) {
    throw new GoogleAuthError('google_token');
  }
  return json.id_token;
}

export async function verifyGoogleIdToken(idToken: string, clientId: string, nonce: string): Promise<GoogleIdentity> {
  let payload: JWTPayload;
  try {
    const verified = await jwtVerify(idToken, GOOGLE_JWKS, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience: clientId,
    });
    payload = verified.payload;
  } catch (error) {
    if (error instanceof GoogleAuthError) throw error;
    throw new GoogleAuthError('google_token');
  }

  const tokenNonce = typeof payload.nonce === 'string' ? payload.nonce : null;
  if (!oauthStateMatches(nonce, tokenNonce)) throw new GoogleAuthError('google_token');
  return assertGoogleIdentity(payload, clientId);
}

export type GoogleAccountDecision =
  | { action: 'login'; userId: string }
  | { action: 'link'; userId: string }
  | { action: 'create' }
  | { action: 'conflict' }
  | { action: 'inactive' };

export function decideGoogleAccount(input: {
  bySub: { id: string; status: string; email: string } | null;
  byEmail: { id: string; status: string; googleSub: string | null } | null;
  sub: string;
}): GoogleAccountDecision {
  if (input.bySub) {
    if (input.bySub.status !== 'active') return { action: 'inactive' };
    return { action: 'login', userId: input.bySub.id };
  }

  if (input.byEmail) {
    if (input.byEmail.status !== 'active') return { action: 'inactive' };
    if (input.byEmail.googleSub && input.byEmail.googleSub !== input.sub) return { action: 'conflict' };
    return { action: 'link', userId: input.byEmail.id };
  }

  return { action: 'create' };
}
