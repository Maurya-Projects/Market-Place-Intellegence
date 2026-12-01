import { NextRequest, NextResponse } from 'next/server';
import { verifyGooglePendingToken } from '@/lib/auth-tokens';
import { GOOGLE_PENDING_COOKIE } from '@/lib/google-oauth';

export async function GET(req: NextRequest) {
  const token = req.cookies.get(GOOGLE_PENDING_COOKIE)?.value;
  const identity = token ? await verifyGooglePendingToken(token) : null;
  if (!identity) {
    return NextResponse.json(
      { error: { code: 'GOOGLE_PENDING_EXPIRED', message: 'Google sign-up expired. Continue with Google again.' } },
      { status: 401 },
    );
  }

  return NextResponse.json({
    data: { email: identity.email, name: identity.name },
    meta: { requestId: crypto.randomUUID() },
  });
}
