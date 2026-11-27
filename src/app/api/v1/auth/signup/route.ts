import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, createSessionToken, TOKEN_COOKIE_NAME } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password, name, workspaceName, marketplace } = body;

    if (!email || !password || !name) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Email, password, and name are required.' } },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: { code: 'USER_EXISTS', message: 'An account with this email already exists.' } },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const orgName = workspaceName?.trim() || `${name}'s Brands`;
    const slugBase = orgName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const slug = `${slugBase}-${Math.random().toString(36).substring(2, 7)}`;

    // Create user and workspace in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: email.toLowerCase().trim(),
          name: name.trim(),
          passwordHash,
          role: 'user',
          emailVerifiedAt: new Date(),
        },
      });

      const workspace = await tx.workspace.create({
        data: {
          name: orgName,
          slug,
          ownerUserId: user.id,
          defaultCurrency: 'INR',
          timezone: 'Asia/Kolkata',
          members: {
            create: {
              userId: user.id,
              role: 'owner',
            },
          },
          wallet: {
            create: {
              availableCredits: 50, // 50 complimentary preview credits
              reservedCredits: 0,
            },
          },
          pincodes: {
            create: {
              pincode: '560001',
              label: 'Bengaluru Central (Default)',
              isDefault: true,
            },
          },
        },
        include: {
          wallet: true,
        },
      });

      // Promotional welcome grant
      if (workspace.wallet) {
        await tx.creditLedger.create({
          data: {
            workspaceId: workspace.id,
            walletId: workspace.wallet.id,
            entryType: 'promotional_grant',
            amount: 50,
            balanceAfter: 50,
            referenceType: 'promotional_grant',
            referenceId: 'welcome-grant',
            idempotencyKey: `grant-welcome-${workspace.id}`,
            description: 'Free trial welcome credits',
            createdBy: 'system',
          },
        });
      }

      return { user, workspace };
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

