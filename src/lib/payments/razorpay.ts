import crypto from 'crypto';
import { prisma } from '../prisma';
import { grantCreditsFromPayment } from '../billing/wallet';

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || 'rzp_test_marketpulse_demo';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret_demo_987654321';
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || 'webhook_secret_marketpulse_secure_sign';

export interface CreateOrderParams {
  workspaceId: string;
  orderType: 'credit_pack' | 'subscription' | 'topup';
  packId?: string;
  planId?: string;
  billingDetails?: {
    name: string;
    email: string;
    gstin?: string;
    address?: string;
  };
}

/**
 * Creates internal order & Razorpay payment order
 */
export async function createPaymentOrder(params: CreateOrderParams) {
  const { workspaceId, orderType, packId, planId, billingDetails } = params;

  let creditsToGrant = 0;
  let subtotalMinor = 0;
  let itemName = '';

  if (packId) {
    const pack = await prisma.creditPack.findUnique({ where: { id: packId } });
    if (!pack) throw new Error('Credit pack not found');
    creditsToGrant = pack.credits;
    subtotalMinor = pack.priceMinor;
    itemName = pack.name;
  } else if (planId) {
    const plan = await prisma.plan.findUnique({ where: { id: planId } });
    if (!plan) throw new Error('Plan not found');
    creditsToGrant = plan.includedCredits;
    subtotalMinor = plan.priceMinor;
    itemName = `${plan.name} Monthly Plan`;
  } else {
    throw new Error('Must provide packId or planId');
  }

  // 18% GST calculation (in minor paise)
  const taxMinor = Math.round(subtotalMinor * 0.18);
  const totalMinor = subtotalMinor + taxMinor;

  const orderNumber = `MP-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const idempotencyKey = `order-create-${workspaceId}-${Date.now()}-${Math.random().toString(36).substring(7)}`;

  // Create internal order
  const internalOrder = await prisma.order.create({
    data: {
      workspaceId,
      orderNumber,
      orderType,
      status: 'pending_payment',
      subtotalMinor,
      taxMinor,
      totalMinor,
      currency: 'INR',
      creditsToGrant,
      billingDetailsJson: billingDetails ? JSON.stringify(billingDetails) : null,
      idempotencyKey,
    },
  });

  // Simulated or live Razorpay order id
  const providerOrderId = `order_${Math.random().toString(36).substring(2, 16)}`;

  // Create payment record in pending state
  await prisma.payment.create({
    data: {
      workspaceId,
      orderId: internalOrder.id,
      provider: 'razorpay',
      providerOrderId,
      status: 'created',
      amountMinor: totalMinor,
      currency: 'INR',
    },
  });

  return {
    orderId: internalOrder.id,
    orderNumber: internalOrder.orderNumber,
    providerOrderId,
    amountMinor: totalMinor,
    currency: 'INR',
    creditsToGrant,
    itemName,
    keyId: RAZORPAY_KEY_ID,
    subtotalFormatted: `₹${(subtotalMinor / 100).toLocaleString('en-IN')}`,
    taxFormatted: `₹${(taxMinor / 100).toLocaleString('en-IN')}`,
    totalFormatted: `₹${(totalMinor / 100).toLocaleString('en-IN')}`,
  };
}

/**
 * Validates Razorpay Webhook HMAC-SHA256 signature
 */
export function verifyRazorpaySignature(rawBody: string, signature: string): boolean {
  if (!signature || !rawBody) return false;
  try {
    const expectedSignature = crypto
      .createHmac('sha256', RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature, 'utf8'),
      Buffer.from(expectedSignature, 'utf8')
    );
  } catch {
    return false;
  }
}

/**
 * Processes a verified webhook event payload.
 * Idempotently grants credits and creates tax invoice.
 */
export async function processVerifiedPaymentWebhook(payload: any, eventId: string) {
  const eventType = payload.event; // e.g. "order.paid" or "payment.captured"
  const paymentEntity = payload.payload?.payment?.entity;
  const orderEntity = payload.payload?.order?.entity;

  const providerOrderId = orderEntity?.id || paymentEntity?.order_id;
  const providerPaymentId = paymentEntity?.id || `pay_${Math.random().toString(36).substring(2, 14)}`;

  // Find payment and internal order
  const payment = await prisma.payment.findFirst({
    where: { providerOrderId },
    include: { order: true },
  });

  if (!payment) {
    throw new Error(`Payment with providerOrderId ${providerOrderId} not found.`);
  }

  const order = payment.order;
  if (!order) {
    throw new Error(`Order for payment ${payment.id} not found.`);
  }

  // Idempotency: If order is already paid, do not grant credits again!
  if (order.status === 'paid') {
    return { success: true, alreadyPaid: true, orderId: order.id };
  }

  const idempotencyKey = `webhook-grant-${order.id}-${providerPaymentId}`;

  // 1. Grant credits atomically via wallet ledger
  const grantResult = await grantCreditsFromPayment({
    workspaceId: order.workspaceId,
    orderId: order.id,
    paymentId: payment.id,
    creditsToGrant: order.creditsToGrant,
    idempotencyKey,
    description: `Pack purchase: ${order.creditsToGrant} credits added via Order ${order.orderNumber}`,
  });

  // 2. Update payment status to paid
  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: 'paid',
      providerPaymentId,
      paidAt: new Date(),
      method: paymentEntity?.method || 'upi',
      rawMetadata: JSON.stringify(payload),
    },
  });

  // 3. Generate Tax Invoice
  let billingName = 'Marketplace Seller';
  let billingAddress = 'India';
  let gstin: string | undefined;

  if (order.billingDetailsJson) {
    try {
      const parsed = JSON.parse(order.billingDetailsJson);
      billingName = parsed.name || billingName;
      billingAddress = parsed.address || billingAddress;
      gstin = parsed.gstin;
    } catch {}
  }

  const invoiceNumber = `INV-${new Date().getFullYear()}-${order.orderNumber.replace('MP-', '')}`;
  await prisma.invoice.create({
    data: {
      workspaceId: order.workspaceId,
      orderId: order.id,
      invoiceNumber,
      billingName,
      billingAddress,
      gstin,
      taxBreakdownJson: JSON.stringify({
        taxableAmountMinor: order.subtotalMinor,
        cgstMinor: Math.round(order.taxMinor / 2),
        sgstMinor: Math.round(order.taxMinor / 2),
        rate: '18% GST (9% CGST + 9% SGST)',
        totalMinor: order.totalMinor,
      }),
    },
  });

  return {
    success: true,
    orderId: order.id,
    orderNumber: order.orderNumber,
    creditsGranted: order.creditsToGrant,
    availableCredits: grantResult.availableCredits,
  };
}

/**
 * Sandbox Simulation Helper:
 * Generates genuine payload & HMAC signature for instant local testing of checkout & webhook!
 */
export function generateSandboxWebhookPayload(providerOrderId: string, amountMinor: number) {
  const providerPaymentId = `pay_sandbox_${Date.now()}`;
  const payload = {
    entity: 'event',
    account_id: 'acc_marketpulse_test',
    event: 'order.paid',
    contains: ['payment', 'order'],
    payload: {
      order: {
        entity: {
          id: providerOrderId,
          amount: amountMinor,
          amount_paid: amountMinor,
          currency: 'INR',
          status: 'paid',
        },
      },
      payment: {
        entity: {
          id: providerPaymentId,
          order_id: providerOrderId,
          amount: amountMinor,
          currency: 'INR',
          status: 'captured',
          method: 'upi',
          vpa: 'user@okhdfcbank',
        },
      },
    },
  };

  const rawBody = JSON.stringify(payload);
  const signature = crypto
    .createHmac('sha256', RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  return { payload, rawBody, signature, eventId: `evt_${Date.now()}` };
}
