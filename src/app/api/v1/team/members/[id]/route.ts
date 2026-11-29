import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { hasPermission, normalizeRole } from '@/lib/permissions';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  teamMemberPatchBodySchema,
} from '@/lib/validation';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    }

    if (!hasPermission(auth.membership.role, 'manage_team')) {
      return NextResponse.json(
        { error: { message: 'Only workspace Admins or Owners can modify member roles.' } },
        { status: 403 }
      );
    }

    const { id: memberId } = await params;
    const { role } = await parseJsonBody(req, teamMemberPatchBodySchema);

    const targetRole = normalizeRole(role);
    if (targetRole === 'owner') {
      return NextResponse.json(
        { error: { message: 'Cannot assign Owner role. Only one Owner per workspace.' } },
        { status: 400 }
      );
    }

    const member = await prisma.workspaceMember.findUnique({
      where: { id: memberId },
    });

    if (!member || member.workspaceId !== auth.workspace.id) {
      return NextResponse.json({ error: { message: 'Member not found in this workspace.' } }, { status: 404 });
    }

    if (member.role === 'owner') {
      return NextResponse.json(
        { error: { message: 'The primary workspace Owner role cannot be modified.' } },
        { status: 400 }
      );
    }

    const updated = await prisma.workspaceMember.update({
      where: { id: memberId },
      data: { role: targetRole },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({
      data: {
        id: updated.id,
        userId: updated.userId,
        name: updated.user.name,
        email: updated.user.email,
        role: normalizeRole(updated.role),
      },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (err: any) {
    if (err instanceof ValidationError) return validationErrorResponse(err);
    console.error('PATCH /api/v1/team/members/[id] error:', err);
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

    if (!hasPermission(auth.membership.role, 'manage_team')) {
      return NextResponse.json(
        { error: { message: 'Only workspace Admins or Owners can remove team members.' } },
        { status: 403 }
      );
    }

    const { id: memberId } = await params;
    const member = await prisma.workspaceMember.findUnique({
      where: { id: memberId },
    });

    if (!member || member.workspaceId !== auth.workspace.id) {
      return NextResponse.json({ error: { message: 'Member not found in this workspace.' } }, { status: 404 });
    }

    if (member.role === 'owner') {
      return NextResponse.json(
        { error: { message: 'Cannot remove the primary workspace Owner.' } },
        { status: 400 }
      );
    }

    await prisma.workspaceMember.delete({
      where: { id: memberId },
    });

    return NextResponse.json({
      data: { success: true, removedMemberId: memberId },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (err: any) {
    console.error('DELETE /api/v1/team/members/[id] error:', err);
    return NextResponse.json({ error: { message: err.message } }, { status: 500 });
  }
}
