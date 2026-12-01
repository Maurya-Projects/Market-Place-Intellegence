import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';
import { runScheduleNow } from '@/lib/schedules/runner';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    if (!hasPermission(auth.membership.role, 'run_scrapes')) {
      return NextResponse.json(
        { error: { message: 'Only Admins and Editors can execute schedules.' } },
        { status: 403 }
      );
    }

    const { id } = await params;
    const result = await runScheduleNow(id, auth.workspace.id, auth.user.id);

    if (!result.ran) {
      const status =
        result.reason === 'not_found'
          ? 404
          : result.reason === 'insufficient_credits' || result.reason === 'cap_reached'
          ? 402
          : 400;
      return NextResponse.json(
        { error: { code: result.reason?.toUpperCase() || 'SCHEDULE_SKIPPED', message: result.message } },
        { status }
      );
    }

    return NextResponse.json({ data: result, meta: { requestId: crypto.randomUUID() } });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}
