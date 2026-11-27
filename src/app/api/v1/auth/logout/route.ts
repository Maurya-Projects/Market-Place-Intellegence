import { NextResponse } from 'next/server';
import { TOKEN_COOKIE_NAME } from '@/lib/auth';

export async function POST() {
  const res = NextResponse.json({
    data: { message: 'Logged out successfully' },
    meta: { requestId: crypto.randomUUID() },
  });

  res.cookies.set(TOKEN_COOKIE_NAME, '', {
    httpOnly: true,
    path: '/',
    expires: new Date(0),
  });

  return res;
}

