import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext, createSessionToken, TOKEN_COOKIE_NAME } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  workspaceCreateBodySchema,
} from '@/lib/validation';

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);
  if (!auth) {
    return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
  }

  return NextResponse.json({
    data: auth.allWorkspaces,
    meta: { requestId: crypto.randomUUID() },
  });
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    }

    const { name } = await parseJsonBody(req, workspaceCreateBodySchema);
    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.random().toString(36).substring(2, 6)}`;

    const workspace = await prisma.workspace.create({
      data: {
        name,
        slug,
        ownerUserId: auth.user.id,
        members: {
          create: {
            userId: auth.user.id,
            role: 'owner',
          },
        },
        wallet: {
          create: {
            availableCredits: 0,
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
    });

    return NextResponse.json({
      data: workspace,
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}
