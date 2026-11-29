import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, createSessionToken, TOKEN_COOKIE_NAME } from '@/lib/auth';
import { createAccountWithWorkspace } from '@/lib/accounts';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body.email === 'string' ? body.email.toLowerCase().trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const workspaceName = typeof body.workspaceName === 'string' ? body.workspaceName : undefined;

    if (!email || !password || !name) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Email, password, and name are required.' } },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Enter a valid email address.' } },
        { status: 400 }
      );
    }

    if (password.length < 8 || password.length > 128) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Password must be 8 to 128 characters.' } },
        { status: 400 }
      );
    }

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

    const token = await createSessionToken({
      userId: result.user.id,
      email: result.user.email,
      name: result.user.name,
      role: result.user.role,
      activeWorkspaceId: result.workspace.id,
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

    res.cookies.set(TOKEN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 3600,
    });

    return res;
  } catch (error: any) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: { code: 'SERVER_ERROR', message: error.message || 'Signup failed' } },
      { status: 500 }
    );
  }
}

