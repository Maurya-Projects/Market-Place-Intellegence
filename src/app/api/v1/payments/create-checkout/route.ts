import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { createPaymentOrder, PaymentOrderError } from '@/lib/payments/razorpay';
import { hasPermission } from '@/lib/permissions';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  createCheckoutBodySchema,
} from '@/lib/validation';

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    if (!hasPermission(auth.membership.role, 'manage_billing')) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Only workspace Admins or Owners can purchase credits.' } },
        { status: 403 }
      );
    }

    const { packId, planId, billingDetails } = await parseJsonBody(req, createCheckoutBodySchema);

    const checkoutOrder = await createPaymentOrder({
      workspaceId: auth.workspace.id,
      orderType: packId ? 'credit_pack' : 'subscription',
      packId,
      planId,
      billingDetails: billingDetails || {
        name: auth.user.name,
        email: auth.user.email,
      },
    });

    return NextResponse.json({
      data: checkoutOrder,
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    const message = error.message || 'Checkout failed';
    const notFound = /not found/i.test(message);
    const status = error instanceof PaymentOrderError ? error.status : notFound ? 404 : 500;
    return NextResponse.json({ error: { message } }, { status });
  }
}
