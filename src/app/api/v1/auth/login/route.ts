import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPassword, setSessionCookies } from '@/lib/auth';
import { parseJsonBody, ValidationError, validationErrorResponse, loginBodySchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await parseJsonBody(req, loginBodySchema);

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        memberships: {
          include: {
            workspace: {
              include: {
                wallet: true,
              },
            },
          },
        },
      },
    });

    if (!user || !user.passwordHash) {
      const message = user && !user.passwordHash
        ? 'This email uses Google sign-in. Continue with Google.'
        : 'Invalid email or password.';
      return NextResponse.json(
        { error: { code: user && !user.passwordHash ? 'USE_GOOGLE' : 'INVALID_CREDENTIALS', message } },
        { status: 401 }
      );
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' } },
        { status: 401 }
      );
    }

    const defaultWorkspace = user.memberships[0]?.workspace;
    if (!defaultWorkspace) {
      return NextResponse.json(
        { error: { code: 'NO_WORKSPACE', message: 'No workspace found for this account.' } },
        { status: 403 }
      );
    }

    const res = NextResponse.json({
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
        workspace: {
          id: defaultWorkspace.id,
          name: defaultWorkspace.name,
          slug: defaultWorkspace.slug,
          availableCredits: defaultWorkspace.wallet?.availableCredits ?? 0,
        },
      },
      meta: { requestId: crypto.randomUUID() },
    });

    await setSessionCookies(res, {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      activeWorkspaceId: defaultWorkspace.id,
    });

    return res;
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    console.error('Login error:', error);
    return NextResponse.json(
      { error: { code: 'SERVER_ERROR', message: error.message || 'Login failed' } },
      { status: 500 }
    );
  }
}

