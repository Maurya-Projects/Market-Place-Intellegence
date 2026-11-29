import { NextRequest, NextResponse } from 'next/server';
import { createSessionToken, TOKEN_COOKIE_NAME } from '@/lib/auth';
import { completeGoogleSignIn } from '@/lib/accounts';
import {
  GOOGLE_FROM_COOKIE,
  GOOGLE_NONCE_COOKIE,
  GOOGLE_STATE_COOKIE,
  GOOGLE_VERIFIER_COOKIE,
  GoogleAuthError,
  exchangeGoogleCode,
  oauthCookieOptions,
  oauthStateMatches,
  readGoogleConfig,
  resolveAppOrigin,
  safeOAuthReturnPath,
  verifyGoogleIdToken,
} from '@/lib/google-oauth';
import type { GoogleAuthErrorCode } from '@/lib/google-auth-errors';

function fail(origin: string, from: '/login' | '/signup', code: GoogleAuthErrorCode) {
  const dest = new URL(from, origin);
  dest.searchParams.set('error', code);
  const res = NextResponse.redirect(dest);
  clearOAuthCookies(res);
  return res;
}

function clearOAuthCookies(res: NextResponse) {
  const cookie = { ...oauthCookieOptions(), maxAge: 0 };
  res.cookies.set(GOOGLE_STATE_COOKIE, '', cookie);
  res.cookies.set(GOOGLE_VERIFIER_COOKIE, '', cookie);
  res.cookies.set(GOOGLE_NONCE_COOKIE, '', cookie);
  res.cookies.set(GOOGLE_FROM_COOKIE, '', cookie);
  res.headers.set('Cache-Control', 'no-store');
  return res;
}

export async function GET(req: NextRequest) {
  const origin = resolveAppOrigin(process.env.NEXT_PUBLIC_APP_URL, req.nextUrl.origin);
  const from = safeOAuthReturnPath(req.cookies.get(GOOGLE_FROM_COOKIE)?.value ?? null);
  const providerError = req.nextUrl.searchParams.get('error');

  if (providerError) {
    return fail(origin, from, providerError === 'access_denied' ? 'google_denied' : 'google_failed');
  }

  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  const expectedState = req.cookies.get(GOOGLE_STATE_COOKIE)?.value;
  const verifier = req.cookies.get(GOOGLE_VERIFIER_COOKIE)?.value;
  const nonce = req.cookies.get(GOOGLE_NONCE_COOKIE)?.value;
  const config = readGoogleConfig();

  if (!config) return fail(origin, from, 'google_not_configured');
  if (!code || !verifier || !nonce || !oauthStateMatches(expectedState, state) || code.length > 2048) {
    return fail(origin, from, 'google_state');
  }

  try {
    const idToken = await exchangeGoogleCode({
      code,
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      redirectUri: `${origin}/api/v1/auth/google/callback`,
      codeVerifier: verifier,
    });
    const identity = await verifyGoogleIdToken(idToken, config.clientId, nonce);
    const account = await completeGoogleSignIn(identity);
    const token = await createSessionToken({
      userId: account.user.id,
      email: account.user.email,
      name: account.user.name,
      role: account.user.role,
      activeWorkspaceId: account.workspace.id,
    });

    const res = NextResponse.redirect(new URL('/dashboard', origin));
    res.cookies.set(TOKEN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 3600,
    });
    return clearOAuthCookies(res);
  } catch (error) {
    const code = error instanceof GoogleAuthError ? error.code : 'google_failed';
    if (!(error instanceof GoogleAuthError)) console.error('Google sign-in failed');
    return fail(origin, from, code);
  }
}
