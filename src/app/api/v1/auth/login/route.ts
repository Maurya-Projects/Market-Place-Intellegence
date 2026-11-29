import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPassword, createSessionToken, TOKEN_COOKIE_NAME } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Email and password are required.' } },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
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

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      activeWorkspaceId: defaultWorkspace.id,
    });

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

    res.cookies.set(TOKEN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 3600,
    });

    return res;
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: { code: 'SERVER_ERROR', message: error.message || 'Login failed' } },
      { status: 500 }
    );
  }
}

