import { NextRequest, NextResponse } from 'next/server';
import {
  TOKEN_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  accessCookieOptions,
  resolveAuthSession,
} from '@/lib/auth-tokens';

/**
 * Session gate. Access tokens last 30 min; when one is expired/missing but the refresh token is
 * valid, a new access token is minted here so pages and API routes never see the gap.
 * It also sends signed-in users away from /login and /signup, and signed-out users away from /dashboard.
 */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Bearer-token API clients bypass cookies; logout must not re-issue cookies it is clearing.
  if (req.headers.get('authorization') || pathname === '/api/v1/auth/logout') {
    return NextResponse.next();
  }

  const result = await resolveAuthSession(
    req.cookies.get(TOKEN_COOKIE_NAME)?.value,
    req.cookies.get(REFRESH_COOKIE_NAME)?.value
  );

  const isAuthPage = pathname === '/login' || pathname === '/signup';
  const isDashboard = pathname.startsWith('/dashboard');

  if (result && isAuthPage) {
    const res = NextResponse.redirect(new URL('/dashboard', req.url));
    if (result.newAccessToken) res.cookies.set(TOKEN_COOKIE_NAME, result.newAccessToken, accessCookieOptions);
    return res;
  }

  if (!result && isDashboard) {
    return NextResponse.redirect(new URL('/login', req.url));
  }

  if (!result?.newAccessToken) return NextResponse.next();

  // Make the fresh token visible to this request's route handlers/server components too.
  const headers = new Headers(req.headers);
  req.cookies.set(TOKEN_COOKIE_NAME, result.newAccessToken);
  headers.set('cookie', req.cookies.toString());
  const res = NextResponse.next({ request: { headers } });
  res.cookies.set(TOKEN_COOKIE_NAME, result.newAccessToken, accessCookieOptions);
  return res;
}

export const config = {
  matcher: ['/dashboard/:path*', '/login', '/signup', '/api/v1/:path*'],
};
