import { NextRequest, NextResponse } from 'next/server';
import { setSessionCookies } from '@/lib/auth';
import { verifyGooglePendingToken } from '@/lib/auth-tokens';
import { completeGoogleSignIn } from '@/lib/accounts';
import { GOOGLE_PENDING_COOKIE, GoogleAuthError, oauthCookieOptions } from '@/lib/google-oauth';
import { googleAuthErrorMessage } from '@/lib/google-auth-errors';
import { parseJsonBody, ValidationError, validationErrorResponse, googleCompleteBodySchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  const token = req.cookies.get(GOOGLE_PENDING_COOKIE)?.value;
  const pending = token ? await verifyGooglePendingToken(token) : null;
  if (!pending) {
    return NextResponse.json(
      { error: { code: 'GOOGLE_PENDING_EXPIRED', message: 'Google sign-up expired. Continue with Google again.' } },
      { status: 401 },
    );
  }

  try {
    const { name, workspaceName } = await parseJsonBody(req, googleCompleteBodySchema);
    const outcome = await completeGoogleSignIn(
      { sub: pending.sub, email: pending.email, name, emailVerified: true },
      { workspaceName },
    );

    if (outcome.kind !== 'ready') {
      return NextResponse.json(
        { error: { code: 'WORKSPACE_REQUIRED', message: 'Workspace name is required.' } },
        { status: 400 },
      );
    }

    const res = NextResponse.json({
      data: {
        user: {
          id: outcome.user.id,
          email: outcome.user.email,
          name: outcome.user.name,
        },
        workspace: {
          id: outcome.workspace.id,
          name: outcome.workspace.name,
          slug: outcome.workspace.slug,
        },
      },
      meta: { requestId: crypto.randomUUID() },
    });

    await setSessionCookies(res, {
      userId: outcome.user.id,
      email: outcome.user.email,
      name: outcome.user.name,
      role: outcome.user.role,
      activeWorkspaceId: outcome.workspace.id,
    });
    res.cookies.set(GOOGLE_PENDING_COOKIE, '', { ...oauthCookieOptions(), maxAge: 0 });
    return res;
  } catch (error: unknown) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    if (error instanceof GoogleAuthError) {
      const status = error.code === 'google_inactive' ? 403 : 409;
      return NextResponse.json(
        { error: { code: error.code, message: googleAuthErrorMessage(error.code) || error.message } },
        { status },
      );
    }
    console.error('Google signup complete failed');
    return NextResponse.json(
      { error: { code: 'SERVER_ERROR', message: 'Could not finish sign-up.' } },
      { status: 500 },
    );
  }
}
