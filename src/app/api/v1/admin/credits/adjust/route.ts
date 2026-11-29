import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext, roleAllows } from '@/lib/auth';
import { adminAdjustCredits } from '@/lib/billing/wallet';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  adminCreditAdjustBodySchema,
} from '@/lib/validation';

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth || !roleAllows(auth.user.role, 'platform_admin')) {
      return NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Platform admin required' } }, { status: 403 });
    }

    const { workspaceId, amount, reason } = await parseJsonBody(req, adminCreditAdjustBodySchema);

    const result = await adminAdjustCredits({
      workspaceId,
      amount,
      reason,
      adminUserId: auth.user.id,
    });

    return NextResponse.json({
      data: result,
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}
