import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  generateSandboxWebhookPayload,
  isSandboxPaymentSimulationAllowed,
  processVerifiedPaymentWebhook,
} from '@/lib/payments/razorpay';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  simulateSandboxPayBodySchema,
} from '@/lib/validation';

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    if (!isSandboxPaymentSimulationAllowed()) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Sandbox payment simulation is not available in production.' } },
        { status: 403 }
      );
    }

    const { orderId } = await parseJsonBody(req, simulateSandboxPayBodySchema);

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });

    if (!order || order.workspaceId !== auth.workspace.id) {
      return NextResponse.json({ error: { message: 'Order not found' } }, { status: 404 });
    }

    const payment = order.payments[0];
    const providerOrderId = payment?.providerOrderId || `order_${Date.now()}`;

    const { payload, eventId } = generateSandboxWebhookPayload(providerOrderId, order.totalMinor);
    const result = await processVerifiedPaymentWebhook(payload, eventId);

    await prisma.paymentWebhookEvent.create({
      data: {
        provider: 'razorpay',
        providerEventId: eventId,
        eventType: 'order.paid',
        signatureValid: true,
        processingStatus: 'processed',
        payloadRedacted: JSON.stringify({ mode: 'sandbox_simulation', orderId }),
        processedAt: new Date(),
      },
    });

    return NextResponse.json({
      data: {
        success: true,
        message: 'Sandbox payment verified and credits added to wallet ledger',
        orderId: result.orderId,
        creditsGranted: result.creditsGranted,
        availableCredits: result.availableCredits,
      },
      meta: { eventId },
    });
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}
