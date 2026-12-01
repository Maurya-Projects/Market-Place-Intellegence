import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, setSessionCookies } from '@/lib/auth';
import { createAccountWithWorkspace } from '@/lib/accounts';
import { parseJsonBody, ValidationError, validationErrorResponse, signupBodySchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  try {
    const { email, password, name, workspaceName } = await parseJsonBody(req, signupBodySchema);

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      const message = existingUser.passwordHash
        ? 'An account with this email already exists.'
        : 'This email already uses Google sign-in. Continue with Google.';
      return NextResponse.json(
        { error: { code: 'USER_EXISTS', message } },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const result = await createAccountWithWorkspace({
      email,
      name,
      passwordHash,
      workspaceName,
    });

    const res = NextResponse.json({
      data: {
        user: {
          id: result.user.id,
          email: result.user.email,
          name: result.user.name,
        },
        workspace: {
          id: result.workspace.id,
          name: result.workspace.name,
          slug: result.workspace.slug,
        },
      },
      meta: { requestId: crypto.randomUUID() },
    });

    await setSessionCookies(res, {
      userId: result.user.id,
      email: result.user.email,
      name: result.user.name,
      role: result.user.role,
      activeWorkspaceId: result.workspace.id,
    });

    return res;
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: { code: 'SERVER_ERROR', message: error.message || 'Signup failed' } },
      { status: 500 }
    );
  }
}
