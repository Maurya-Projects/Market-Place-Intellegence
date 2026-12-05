import { NextRequest, NextResponse } from 'next/server';
import {
  getAuthContext,
  setSessionCookies,
  TOKEN_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
} from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { hasPermission } from '@/lib/permissions';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  workspacePatchBodySchema,
} from '@/lib/validation';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    }

    const { id: workspaceId } = await params;

    // Check membership
    const membership = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId: auth.user.id,
        },
      },
      include: {
        workspace: {
          include: {
            wallet: true,
            _count: { select: { members: true, products: true, pincodes: true } },
          },
        },
      },
    });

    if (!membership && auth.user.role !== 'platform_admin') {
      return NextResponse.json({ error: { message: 'Workspace not found or unauthorized.' } }, { status: 403 });
    }

    const ws = membership?.workspace;

    return NextResponse.json({
      data: {
        id: ws?.id,
        name: ws?.name,
        slug: ws?.slug,
        status: ws?.status,
        defaultCurrency: ws?.defaultCurrency,
        timezone: ws?.timezone,
        availableCredits: ws?.wallet?.availableCredits ?? 0,
        memberCount: ws?._count?.members ?? 0,
        productCount: ws?._count?.products ?? 0,
        pincodeCount: ws?._count?.pincodes ?? 0,
        currentUserRole: membership?.role,
      },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (err: any) {
    console.error('GET /api/v1/workspaces/[id] error:', err);
    return NextResponse.json({ error: { message: err.message } }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    }

    const { id: workspaceId } = await params;

    // Verify membership & permission
    const membership = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId: auth.user.id,
        },
      },
    });

    if (!membership) {
      return NextResponse.json({ error: { message: 'Workspace membership not found.' } }, { status: 403 });
    }

    if (!hasPermission(membership.role, 'manage_workspace')) {
      return NextResponse.json(
        { error: { message: 'Only workspace Admins or Owners can modify workspace profile.' } },
        { status: 403 }
      );
    }

    const { name } = await parseJsonBody(req, workspacePatchBodySchema);
    const trimmedName = name.slice(0, 255);

    const updated = await prisma.workspace.update({
      where: { id: workspaceId },
      data: {
        name: trimmedName,
      },
    });

    return NextResponse.json({
      data: {
        id: updated.id,
        name: updated.name,
        slug: updated.slug,
      },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (err: any) {
    if (err instanceof ValidationError) return validationErrorResponse(err);
    console.error('PATCH /api/v1/workspaces/[id] error:', err);
    return NextResponse.json({ error: { message: err.message } }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    }

    const { id: workspaceId } = await params;

    const membership = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId: auth.user.id,
        },
      },
    });

    if (!(membership && membership.role === 'owner')) {
      return NextResponse.json(
        { error: { message: 'Only the workspace owner can delete this workspace.' } },
        { status: 403 }
      );
    }

    const wasActive = auth.workspace.id === workspaceId;
    await prisma.workspace.delete({ where: { id: workspaceId } });

    const remaining = await prisma.workspaceMember.findFirst({
      where: { userId: auth.user.id },
      orderBy: { joinedAt: 'asc' },
    });

    const res = NextResponse.json({
      data: {
        deletedId: workspaceId,
        remainingWorkspaceId: remaining?.workspaceId ?? null,
      },
      meta: { requestId: crypto.randomUUID() },
    });

    if (wasActive) {
      if (remaining) {
        await setSessionCookies(res, {
          userId: auth.user.id,
          email: auth.user.email,
          name: auth.user.name,
          role: auth.user.role,
          activeWorkspaceId: remaining.workspaceId,
        });
      } else {
        for (const name of [TOKEN_COOKIE_NAME, REFRESH_COOKIE_NAME]) {
          res.cookies.set(name, '', { httpOnly: true, path: '/', expires: new Date(0) });
        }
      }
    }

    return res;
  } catch (err: any) {
    console.error('DELETE /api/v1/workspaces/[id] error:', err);
    return NextResponse.json({ error: { message: err.message } }, { status: 500 });
  }
}
