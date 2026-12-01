import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext, setSessionCookies } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  workspaceSwitchBodySchema,
} from '@/lib/validation';

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    }

    const { workspaceId } = await parseJsonBody(req, workspaceSwitchBodySchema);
    const membership = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId: auth.user.id,
        },
      },
      include: { workspace: true },
    });

    if (!membership) {
      return NextResponse.json({ error: { message: 'Workspace membership not found' } }, { status: 403 });
    }

    const res = NextResponse.json({
      data: {
        workspace: {
          id: membership.workspace.id,
          name: membership.workspace.name,
          slug: membership.workspace.slug,
          role: membership.role,
        },
      },
      meta: { requestId: crypto.randomUUID() },
    });

    await setSessionCookies(res, {
      userId: auth.user.id,
      email: auth.user.email,
      name: auth.user.name,
      role: auth.user.role,
      activeWorkspaceId: workspaceId,
    });

    return res;
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}
