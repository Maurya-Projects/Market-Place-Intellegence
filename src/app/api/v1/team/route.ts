import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { hasPermission, getWorkspacePlanInfo, normalizeRole } from '@/lib/permissions';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    }

    const [members, planInfo] = await Promise.all([
      prisma.workspaceMember.findMany({
        where: { workspaceId: auth.workspace.id },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
              status: true,
            },
          },
        },
        orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
      }),
      getWorkspacePlanInfo(auth.workspace.id),
    ]);

    return NextResponse.json({
      data: {
        workspaceId: auth.workspace.id,
        workspaceName: auth.workspace.name,
        currentUserRole: auth.membership.role,
        canManageTeam: hasPermission(auth.membership.role, 'manage_team'),
        planInfo,
        members: members.map((m) => ({
          id: m.id,
          userId: m.userId,
          name: m.user.name,
          email: m.user.email,
          role: normalizeRole(m.role),
          rawRole: m.role,
          status: m.user.status,
          joinedAt: m.joinedAt,
          isOwner: m.role === 'owner',
          isCurrentUser: m.userId === auth.user.id,
        })),
      },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (err: any) {
    console.error('GET /api/v1/team error:', err);
    return NextResponse.json({ error: { message: err.message } }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    }

    // RBAC check: only admins and owners can invite team members
    if (!hasPermission(auth.membership.role, 'manage_team')) {
      return NextResponse.json(
        {
          error: {
            code: 'FORBIDDEN',
            message: 'Only workspace Admins or Owners have permission to invite team members.',
          },
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { email, role = 'editor' } = body;

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json(
        { error: { message: 'A valid email address is required to invite a member.' } },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const targetRole = normalizeRole(role);
    if (targetRole === 'owner') {
      return NextResponse.json(
        { error: { message: 'Cannot invite a user as Owner. Choose Admin, Editor, or Reviewer.' } },
        { status: 400 }
      );
    }

    // Check Plan Seat Limits
    const planInfo = await getWorkspacePlanInfo(auth.workspace.id);
    if (!planInfo.canInviteMore) {
      const upgradeMsg = planInfo.isMonthlyPlan
        ? `Your active plan (${planInfo.planName}) includes ${planInfo.seatLimit} seats, which are all occupied. Please upgrade to a higher tier plan to add more members.`
        : `Your current workspace is on the Pay-As-You-Go plan which includes 1 member seat. Upgrade to a Growth or Agency monthly plan to invite team members.`;

      return NextResponse.json(
        {
          error: {
            code: 'SEAT_LIMIT_REACHED',
            message: upgradeMsg,
            seatLimit: planInfo.seatLimit,
            seatsUsed: planInfo.seatsUsed,
          },
        },
        { status: 403 }
      );
    }

    // Find or create user
    let user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (user) {
      // Check if already a member of this workspace
      const existingMembership = await prisma.workspaceMember.findUnique({
        where: {
          workspaceId_userId: {
            workspaceId: auth.workspace.id,
            userId: user.id,
          },
        },
      });

      if (existingMembership) {
        return NextResponse.json(
          { error: { message: `User ${normalizedEmail} is already a member of this workspace.` } },
          { status: 409 }
        );
      }
    } else {
      // Create pending user account
      const username = normalizedEmail.split('@')[0];
      user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          name: username.charAt(0).toUpperCase() + username.slice(1),
          status: 'pending_invite',
          role: 'user',
        },
      });
    }

    // Create WorkspaceMember
    const membership = await prisma.workspaceMember.create({
      data: {
        workspaceId: auth.workspace.id,
        userId: user.id,
        role: targetRole,
        invitedBy: auth.user.id,
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, status: true },
        },
      },
    });

    const updatedPlanInfo = await getWorkspacePlanInfo(auth.workspace.id);

    return NextResponse.json({
      data: {
        member: {
          id: membership.id,
          userId: membership.userId,
          name: membership.user.name,
          email: membership.user.email,
          role: normalizeRole(membership.role),
          joinedAt: membership.joinedAt,
        },
        planInfo: updatedPlanInfo,
      },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (err: any) {
    console.error('POST /api/v1/team error:', err);
    return NextResponse.json({ error: { message: err.message } }, { status: 500 });
  }
}
