import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyRazorpaySignature, processVerifiedPaymentWebhook } from '@/lib/payments/razorpay';

export async function POST(req: NextRequest) {
  try {
    const signature = req.headers.get('x-razorpay-signature') || '';
    const rawBody = await req.text();

    if (!rawBody) {
      return NextResponse.json({ error: { message: 'Missing webhook body' } }, { status: 400 });
    }

    // 1. Mandatory HMAC-SHA256 signature verification
    const isValid = verifyRazorpaySignature(rawBody, signature);
    if (!isValid) {
      console.warn('Rejected webhook with invalid Razorpay signature');
      return NextResponse.json({ error: { message: 'Invalid webhook signature' } }, { status: 400 });
    }

    let payload: any;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: { message: 'Malformed JSON payload' } }, { status: 400 });
    }

    const eventId = req.headers.get('x-razorpay-event-id') || `evt_${Date.now()}`;
    const eventType = payload.event;

    // 2. Check duplicate webhook event for idempotency
    const existingEvent = await prisma.paymentWebhookEvent.findUnique({
      where: {
        provider_providerEventId: {
          provider: 'razorpay',
          providerEventId: eventId,
        },
      },
    });

    if (existingEvent && existingEvent.processingStatus === 'processed') {
      return NextResponse.json({
        data: { message: 'Event already processed idempotently' },
        meta: { eventId },
      });
    }

    // Record webhook receipt
    await prisma.paymentWebhookEvent.upsert({
      where: {
        provider_providerEventId: {
          provider: 'razorpay',
          providerEventId: eventId,
        },
      },
      update: {
        signatureValid: true,
        processingStatus: 'received',
      },
      create: {
        provider: 'razorpay',
        providerEventId: eventId,
        eventType: eventType || 'unknown',
        signatureValid: true,
        processingStatus: 'received',
        payloadRedacted: JSON.stringify({ event: eventType }),
      },
    });

    // 3. Process payment event
    if (eventType === 'order.paid' || eventType === 'payment.captured') {
      const result = await processVerifiedPaymentWebhook(payload, eventId);

      await prisma.paymentWebhookEvent.update({
        where: {
          provider_providerEventId: {
            provider: 'razorpay',
            providerEventId: eventId,
          },
        },
        data: {
          processingStatus: 'processed',
          processedAt: new Date(),
        },
      });

      return NextResponse.json({
        data: {
          status: 'success',
          orderId: result.orderId,
          creditsGranted: result.creditsGranted,
          availableCredits: result.availableCredits,
        },
        meta: { eventId },
      });
    }

    // Other events (e.g. payment.failed, etc.)
    await prisma.paymentWebhookEvent.update({
      where: {
        provider_providerEventId: {
          provider: 'razorpay',
          providerEventId: eventId,
        },
      },
      data: {
        processingStatus: 'ignored',
        processedAt: new Date(),
      },
    });

    return NextResponse.json({
      data: { status: 'ignored', message: `Unhandled event type ${eventType}` },
      meta: { eventId },
    });
  } catch (error: any) {
    console.error('Webhook processing failure:', error);
    return NextResponse.json(
      { error: { message: error.message || 'Webhook internal error' } },
      { status: 500 }
    );
  }
}

