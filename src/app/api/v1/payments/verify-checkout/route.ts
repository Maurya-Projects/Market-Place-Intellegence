import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { verifyAndConfirmCheckoutPayment } from '@/lib/payments/razorpay';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  verifyCheckoutBodySchema,
} from '@/lib/validation';

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    }

    const body = await parseJsonBody(req, verifyCheckoutBodySchema);

    const result = await verifyAndConfirmCheckoutPayment({
      internalOrderId: body.internalOrderId,
      workspaceId: auth.workspace.id,
      razorpayOrderId: body.razorpayOrderId,
      razorpayPaymentId: body.razorpayPaymentId,
      razorpaySignature: body.razorpaySignature,
    });

    return NextResponse.json({
      data: result,
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    console.error('Checkout payment verification failure:', error);
    return NextResponse.json(
      { error: { message: error.message || 'Payment verification failed' } },
      { status: 400 }
    );
  }
}
