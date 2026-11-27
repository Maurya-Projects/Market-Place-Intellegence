import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { generateSandboxWebhookPayload, processVerifiedPaymentWebhook } from '@/lib/payments/razorpay';

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const { orderId } = await req.json();
    if (!orderId) {
      return NextResponse.json({ error: { message: 'orderId is required' } }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });

    if (!order || order.workspaceId !== auth.workspace.id) {
      return NextResponse.json({ error: { message: 'Order not found' } }, { status: 404 });
    }

    const payment = order.payments[0];
    const providerOrderId = payment?.providerOrderId || `order_${Date.now()}`;

    // Generate genuine HMAC signature and payload
    const { payload, eventId } = generateSandboxWebhookPayload(
      providerOrderId,
      order.totalMinor
    );

    // Process through the authoritative verified webhook engine
    const result = await processVerifiedPaymentWebhook(payload, eventId);

    // Record verified webhook event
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
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

