import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { hasPermission } from '@/lib/permissions';
import { computeNextRunAt } from '@/lib/schedules/runner';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  scheduleCreateBodySchema,
} from '@/lib/validation';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const schedules = await prisma.scrapeSchedule.findMany({
      where: { workspaceId: auth.workspace.id },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      data: schedules.map((s) => ({
        ...s,
        pincodes: JSON.parse(s.pincodesJson || '[]'),
        productIds: s.productIdsJson ? JSON.parse(s.productIdsJson) : null,
        scheduledTimes: JSON.parse(s.scheduledTimesJson || '[]'),
        timezone: s.timezone,
        maxCreditsPerRun: s.maxCreditsPerRun,
      })),
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    if (!hasPermission(auth.membership.role, 'run_scrapes')) {
      return NextResponse.json(
        { error: { message: 'Only Admins and Editors can create recurring scrape schedules.' } },
        { status: 403 }
      );
    }

    const body = await parseJsonBody(req, scheduleCreateBodySchema);
    const nextRunAt = computeNextRunAt(body.frequency, new Date());

    const schedule = await prisma.scrapeSchedule.create({
      data: {
        workspaceId: auth.workspace.id,
        createdBy: auth.user.id,
        name: body.name,
        frequency: body.frequency,
        marketplace: body.marketplace,
        targetMode: body.targetMode,
        productIdsJson: body.productIds && body.productIds.length > 0 ? JSON.stringify(body.productIds) : null,
        pincodesJson: JSON.stringify(body.pincodes),
        scheduledTimesJson: JSON.stringify(body.scheduledTimes ?? []),
        timezone: body.timezone ?? 'Asia/Kolkata',
        maxCreditsPerRun: body.maxCreditsPerRun ?? 100000,
        includeReviews: body.includeReviews,
        selectedAttributesJson: body.selectedAttributes ? JSON.stringify(body.selectedAttributes) : null,
        monthlyCreditCap: body.monthlyCreditCap,
        creditsSpentThisMonth: 0,
        status: 'active',
        nextRunAt,
      },
    });

    return NextResponse.json({
      data: {
        ...schedule,
        pincodes: body.pincodes,
        productIds: body.productIds ?? null,
        scheduledTimes: body.scheduledTimes ?? [],
        timezone: body.timezone ?? 'Asia/Kolkata',
        maxCreditsPerRun: body.maxCreditsPerRun ?? 100000,
      },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}
