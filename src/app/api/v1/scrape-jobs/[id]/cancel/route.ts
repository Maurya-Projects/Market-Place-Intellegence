import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { atomicSettleAndRelease } from '@/lib/billing/wallet';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const { id } = await params;
    const job = await prisma.scrapeJob.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!job || job.workspaceId !== auth.workspace.id) {
      return NextResponse.json({ error: { message: 'Job not found' } }, { status: 404 });
    }

    if (job.status === 'completed' || job.status === 'cancelled') {
      return NextResponse.json(
        { error: { message: `Cannot cancel job in ${job.status} state` } },
        { status: 400 }
      );
    }

    // Cancel queued items
    await prisma.scrapeJobItem.updateMany({
      where: { jobId: job.id, status: 'queued' },
      data: { status: 'cancelled' },
    });

    // Calculate credits for succeeded items vs remaining
    const succeededItems = await prisma.scrapeJobItem.findMany({
      where: { jobId: job.id, status: 'succeeded' },
    });
    const settledCredits = succeededItems.reduce((acc, it) => acc + it.creditsSettled, 0);

    const settlement = await atomicSettleAndRelease({
      workspaceId: job.workspaceId,
      jobId: job.id,
      actualCreditsToSettle: settledCredits,
      totalReserved: job.creditsEstimated,
      reason: `Job cancelled by user: ${settledCredits} settled, remainder released.`,
      actor: `user:${auth.user.id}`,
    });

    const updated = await prisma.scrapeJob.update({
      where: { id: job.id },
      data: {
        status: 'cancelled',
        creditsSettled: settledCredits,
        creditsReleased: settlement.creditsReleased,
        completedAt: new Date(),
      },
    });

    return NextResponse.json({
      data: updated,
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

