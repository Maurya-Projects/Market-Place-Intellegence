import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext, roleAllows } from '@/lib/auth';
import { adminAdjustCredits } from '@/lib/billing/wallet';

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth || !roleAllows(auth.user.role, 'platform_admin')) {
      return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Platform admin required' } }, { status: 403 });
    }

    const body = await req.json();
    const { workspaceId, amount, reason } = body;

    if (!workspaceId || amount === undefined || !reason) {
      return NextResponse.json(
        { error: { message: 'workspaceId, amount, and reason are required' } },
        { status: 400 }
      );
    }

    const result = await adminAdjustCredits({
      workspaceId,
      amount: parseInt(amount),
      reason,
      adminUserId: auth.user.id,
    });

    return NextResponse.json({
      data: result,
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

