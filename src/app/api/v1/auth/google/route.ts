import { NextRequest, NextResponse } from 'next/server';
import {
  GOOGLE_FROM_COOKIE,
  GOOGLE_NONCE_COOKIE,
  GOOGLE_STATE_COOKIE,
  GOOGLE_VERIFIER_COOKIE,
  googleAuthorizeUrl,
  oauthCookieOptions,
  pkceChallenge,
  publicRequestOrigin,
  randomOAuthSecret,
  readGoogleConfig,
  resolveAppOrigin,
  safeOAuthReturnPath,
} from '@/lib/google-oauth';

export async function GET(req: NextRequest) {
  const origin = resolveAppOrigin(process.env.NEXT_PUBLIC_APP_URL, publicRequestOrigin(req.headers, req.nextUrl.origin), process.env.RENDER_EXTERNAL_URL);
  const from = safeOAuthReturnPath(req.nextUrl.searchParams.get('from'));
  const config = readGoogleConfig();

  if (!config) {
    const dest = new URL(from, origin);
    dest.searchParams.set('error', 'google_not_configured');
    return NextResponse.redirect(dest);
  }

  const state = randomOAuthSecret();
  const verifier = randomOAuthSecret();
  const nonce = randomOAuthSecret();
  const redirectUri = `${origin}/api/v1/auth/google/callback`;
  const googleUrl = googleAuthorizeUrl({
    clientId: config.clientId,
    redirectUri,
    state,
    codeChallenge: pkceChallenge(verifier),
    nonce,
  });

  const res = NextResponse.redirect(googleUrl);
  res.headers.set('Cache-Control', 'no-store');
  const cookie = oauthCookieOptions();
  res.cookies.set(GOOGLE_STATE_COOKIE, state, cookie);
  res.cookies.set(GOOGLE_VERIFIER_COOKIE, verifier, cookie);
  res.cookies.set(GOOGLE_NONCE_COOKIE, nonce, cookie);
  res.cookies.set(GOOGLE_FROM_COOKIE, from === '/signup' ? 'signup' : 'login', cookie);
  return res;
}
