import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createAndQueueScrapeJob } from '@/lib/scraper/job-runner';
import { hasPermission } from '@/lib/permissions';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  scrapeJobCreateBodySchema,
} from '@/lib/validation';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const searchParams = req.nextUrl.searchParams;
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20')));

    const jobs = await prisma.scrapeJob.findMany({
      where: { workspaceId: auth.workspace.id },
      include: {
        items: {
          select: {
            id: true,
            status: true,
            marketplace: true,
            identifier: true,
            pincode: true,
            creditsSettled: true,
            errorCode: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return NextResponse.json({
      data: jobs.map((j) => ({
        id: j.id,
        status: j.status,
        requestedTargets: j.requestedTargetCount,
        uniqueTargets: j.uniqueTargetCount,
        successCount: j.successCount,
        failureCount: j.failureCount,
        cancelledCount: j.cancelledCount,
        creditsEstimated: j.creditsEstimated,
        creditsSettled: j.creditsSettled,
        creditsReleased: j.creditsReleased,
        startedAt: j.startedAt,
        completedAt: j.completedAt,
        createdAt: j.createdAt,
        itemsSummary: j.items.map((it) => ({
          marketplace: it.marketplace,
          identifier: it.identifier,
          pincode: it.pincode,
          status: it.status,
          creditsSettled: it.creditsSettled,
        })),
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
        { error: { message: 'Reviewers have read-only access. Only Admins and Editors can trigger scrape jobs.' } },
        { status: 403 }
      );
    }

    const { quoteId } = await parseJsonBody(req, scrapeJobCreateBodySchema);

    const job = await createAndQueueScrapeJob({
      workspaceId: auth.workspace.id,
      userId: auth.user.id,
      quoteId,
    });

    return NextResponse.json({
      data: {
        jobId: job.id,
        status: job.status,
        creditsEstimated: job.creditsEstimated,
        itemsCount: job.uniqueTargetCount,
      },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

