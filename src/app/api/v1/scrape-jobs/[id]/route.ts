import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const { id } = await params;
    const job = await prisma.scrapeJob.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: true,
            attempts: true,
          },
        },
      },
    });

    if (!job || job.workspaceId !== auth.workspace.id) {
      return NextResponse.json({ error: { message: 'Scrape job not found' } }, { status: 404 });
    }

    const reservation = await prisma.creditReservation.findUnique({
      where: { jobId: job.id },
    });

    return NextResponse.json({
      data: {
        ...job,
        reservation,
      },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}
