import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { verifyAndConfirmCheckoutPayment } from '@/lib/payments/razorpay';

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    }

    const body = await req.json();
    const { internalOrderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = body;

    if (!internalOrderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json(
        { error: { message: 'Missing payment signature verification parameters' } },
        { status: 400 }
      );
    }

    const result = await verifyAndConfirmCheckoutPayment({
      internalOrderId,
      workspaceId: auth.workspace.id,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    return NextResponse.json({
      data: result,
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    console.error('Checkout payment verification failure:', error);
    return NextResponse.json(
      { error: { message: error.message || 'Payment verification failed' } },
      { status: 400 }
    );
  }
}
