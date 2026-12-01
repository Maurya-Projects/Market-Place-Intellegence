import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { hasPermission } from '@/lib/permissions';
import { computeNextRunAt } from '@/lib/schedules/runner';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  schedulePatchBodySchema,
} from '@/lib/validation';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    if (!hasPermission(auth.membership.role, 'run_scrapes')) {
      return NextResponse.json(
        { error: { message: 'Only Admins and Editors can update schedules.' } },
        { status: 403 }
      );
    }

    const { id } = await params;
    const existing = await prisma.scrapeSchedule.findUnique({ where: { id } });
    if (!existing || existing.workspaceId !== auth.workspace.id) {
      return NextResponse.json({ error: { message: 'Schedule not found' } }, { status: 404 });
    }

    const body = await parseJsonBody(req, schedulePatchBodySchema);
    const nextRunAt =
      body.frequency && body.frequency !== existing.frequency
        ? computeNextRunAt(body.frequency, new Date())
        : undefined;

    const updated = await prisma.scrapeSchedule.update({
      where: { id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.frequency !== undefined ? { frequency: body.frequency } : {}),
        ...(body.status !== undefined ? { status: body.status, lastError: null } : {}),
        ...(body.monthlyCreditCap !== undefined ? { monthlyCreditCap: body.monthlyCreditCap } : {}),
        ...(body.includeReviews !== undefined ? { includeReviews: body.includeReviews } : {}),
        ...(nextRunAt ? { nextRunAt } : {}),
      },
    });

    return NextResponse.json({ data: updated, meta: { requestId: crypto.randomUUID() } });
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    if (!hasPermission(auth.membership.role, 'run_scrapes')) {
      return NextResponse.json(
        { error: { message: 'Only Admins and Editors can delete schedules.' } },
        { status: 403 }
      );
    }

    const { id } = await params;
    const existing = await prisma.scrapeSchedule.findUnique({ where: { id } });
    if (!existing || existing.workspaceId !== auth.workspace.id) {
      return NextResponse.json({ error: { message: 'Schedule not found' } }, { status: 404 });
    }

    await prisma.scrapeSchedule.delete({ where: { id } });
    return NextResponse.json({ data: { deleted: true }, meta: { requestId: crypto.randomUUID() } });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}
