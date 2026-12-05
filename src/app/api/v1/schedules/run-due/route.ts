import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';
import { runDueSchedules, SCHEDULE_AUTO_RUN } from '@/lib/schedules/runner';

export async function POST(req: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    const headerSecret = req.headers.get('x-cron-secret');
    if (cronSecret && headerSecret && headerSecret === cronSecret) {
      const results = await runDueSchedules();
      return NextResponse.json({
        data: { results, autoRun: SCHEDULE_AUTO_RUN },
        meta: { requestId: crypto.randomUUID() },
      });
    }

    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    if (!hasPermission(auth.membership.role, 'run_scrapes')) {
      return NextResponse.json({ error: { code: 'FORBIDDEN' } }, { status: 403 });
    }

    const results = await runDueSchedules(auth.workspace.id, auth.user.id);
    return NextResponse.json({
      data: { results, autoRun: SCHEDULE_AUTO_RUN },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}
