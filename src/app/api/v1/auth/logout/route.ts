import { NextResponse } from 'next/server';
import { TOKEN_COOKIE_NAME, REFRESH_COOKIE_NAME } from '@/lib/auth';

export async function POST() {
  const res = NextResponse.json({
    data: { message: 'Logged out successfully' },
    meta: { requestId: crypto.randomUUID() },
  });

  for (const name of [TOKEN_COOKIE_NAME, REFRESH_COOKIE_NAME]) {
    res.cookies.set(name, '', { httpOnly: true, path: '/', expires: new Date(0) });
  }

  return res;
}

