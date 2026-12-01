import { NextRequest, NextResponse } from 'next/server';
import { setSessionCookies } from '@/lib/auth';
import { createGooglePendingToken } from '@/lib/auth-tokens';
import { completeGoogleSignIn } from '@/lib/accounts';
import {
  GOOGLE_FROM_COOKIE,
  GOOGLE_NONCE_COOKIE,
  GOOGLE_PENDING_COOKIE,
  GOOGLE_STATE_COOKIE,
  GOOGLE_VERIFIER_COOKIE,
  GoogleAuthError,
  exchangeGoogleCode,
  googleNewUserPath,
  oauthCookieOptions,
  oauthStateMatches,
  publicRequestOrigin,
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
  const origin = resolveAppOrigin(process.env.NEXT_PUBLIC_APP_URL, publicRequestOrigin(req.headers, req.nextUrl.origin), process.env.RENDER_EXTERNAL_URL);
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
    const outcome = await completeGoogleSignIn(identity);
    if (outcome.kind === 'needs_details') {
      const dest = new URL(googleNewUserPath('create'), origin);
      dest.searchParams.set('google', '1');
      const res = NextResponse.redirect(dest);
      res.cookies.set(
        GOOGLE_PENDING_COOKIE,
        await createGooglePendingToken({ sub: identity.sub, email: identity.email, name: identity.name }),
        oauthCookieOptions(),
      );
      return clearOAuthCookies(res);
    }
    const res = NextResponse.redirect(new URL(googleNewUserPath('login'), origin));
    await setSessionCookies(res, {
      userId: outcome.user.id,
      email: outcome.user.email,
      name: outcome.user.name,
      role: outcome.user.role,
      activeWorkspaceId: outcome.workspace.id,
    });
    return clearOAuthCookies(res);
  } catch (error) {
    const code = error instanceof GoogleAuthError ? error.code : 'google_failed';
    if (!(error instanceof GoogleAuthError)) console.error('Google sign-in failed');
    return fail(origin, from, code);
  }
}
