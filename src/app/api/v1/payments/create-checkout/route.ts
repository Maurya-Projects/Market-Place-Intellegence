import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { createPaymentOrder } from '@/lib/payments/razorpay';

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const body = await req.json();
    const { packId, planId, billingDetails } = body;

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
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

