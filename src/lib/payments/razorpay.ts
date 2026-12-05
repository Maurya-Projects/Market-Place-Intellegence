import crypto from 'crypto';
import { createRequire } from 'module';
import { prisma } from '../prisma';
import { grantCreditsFromPayment } from '../billing/wallet';
import { activatePaidSubscription } from '../billing/subscription';

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || 'rzp_test_marketpulse_demo';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret_demo_987654321';
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || 'webhook_secret_marketpulse_secure_sign';

let razorpayClient: any = null;
try {
  // ESM-safe load of the CJS razorpay SDK (node --test / Next both work)
  const cjsRequire = createRequire(import.meta.url);
  const Razorpay = cjsRequire('razorpay');
  if (RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET && !RAZORPAY_KEY_ID.includes('demo')) {
    razorpayClient = new Razorpay({
      key_id: RAZORPAY_KEY_ID,
      key_secret: RAZORPAY_KEY_SECRET,
    });
  }
} catch (e) {
  console.warn('Razorpay client init:', e);
}

/** Sandbox "fake pay" is only for local/demo — never free credits in production. */
export function isSandboxPaymentSimulationAllowed(): boolean {
  if (process.env.NODE_ENV === 'production') return false;
  return RAZORPAY_KEY_ID.includes('demo') || !process.env.RAZORPAY_KEY_ID;
}

const MIN_ORDER_AMOUNT_MINOR = 100;

export class PaymentOrderError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = 'PaymentOrderError';
    this.status = status;
  }
}

/** Creates the Razorpay order (amount in paise). Never falls back to a fake id. */
export async function createProviderOrder(
  client: { orders: { create: (body: any) => Promise<{ id?: string }> } },
  params: { amountMinor: number; receipt: string; notes?: Record<string, string> }
): Promise<string> {
  const { amountMinor, receipt, notes } = params;
  if (!Number.isInteger(amountMinor) || amountMinor < MIN_ORDER_AMOUNT_MINOR) {
    throw new PaymentOrderError(`Order amount must be at least ${MIN_ORDER_AMOUNT_MINOR} paise.`, 400);
  }
  try {
    const order = await client.orders.create({ amount: amountMinor, currency: 'INR', receipt, notes });
    if (!order?.id) throw new Error('Razorpay returned no order id.');
    return order.id;
  } catch (err: any) {
    // The Razorpay SDK rejects with a plain object: { statusCode, error: { description } }
    const reason = err?.error?.description || err?.message || 'unknown error';
    throw new PaymentOrderError(`Razorpay order creation failed: ${reason}`, 500);
  }
}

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

  // Create the Razorpay order first so a gateway failure leaves no orphan pending order.
  // Without a client, only the local sandbox simulator may use a placeholder order id.
  let providerOrderId = `order_${Math.random().toString(36).substring(2, 16)}`;
  if (razorpayClient) {
    providerOrderId = await createProviderOrder(razorpayClient, {
      amountMinor: totalMinor,
      receipt: orderNumber,
      notes: { workspaceId, orderNumber, ...(planId ? { planId } : {}) },
    });
  } else if (!isSandboxPaymentSimulationAllowed()) {
    throw new PaymentOrderError('Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.', 500);
  }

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
      billingDetailsJson: JSON.stringify({
        ...(billingDetails || {}),
        ...(planId ? { planId } : {}),
        ...(packId ? { packId } : {}),
      }),
      idempotencyKey,
    },
  });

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
 * Validates Razorpay Checkout Payment Signature: HMAC-SHA256(order_id + "|" + payment_id, secret)
 */
export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = params;
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) return false;
  try {
    const expectedSignature = crypto
      .createHmac('sha256', RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(razorpaySignature, 'utf8'),
      Buffer.from(expectedSignature, 'utf8')
    );
  } catch {
    return false;
  }
}

/**
 * Server-authoritative verification of Razorpay Checkout completion:
 * Verifies the cryptographic HMAC signature, grants credits atomically, and issues a tax invoice.
 */
export async function verifyAndConfirmCheckoutPayment(params: {
  internalOrderId: string;
  workspaceId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}) {
  const { internalOrderId, workspaceId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = params;

  // 1. Verify cryptographic signature
  const isValid = verifyRazorpayPaymentSignature({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  });

  if (!isValid) {
    throw new Error('Invalid Razorpay payment signature. Payment could not be verified.');
  }

  // 2. Fetch internal order and payment
  const order = await prisma.order.findUnique({
    where: { id: internalOrderId },
    include: { payments: true },
  });

  if (!order || order.workspaceId !== workspaceId) {
    throw new Error(`Order ${internalOrderId} not found.`);
  }

  const matchedPayment = order.payments.find(
    (p) => p.providerOrderId === razorpayOrderId && p.amountMinor === order.totalMinor
  );
  if (!matchedPayment) {
    throw new Error('Payment does not match this order.');
  }

  // Idempotency: If order is already paid, still attach the monthly plan.
  if (order.status === 'paid') {
    await activatePaidSubscription(order);
    const wallet = await prisma.wallet.findUnique({ where: { workspaceId: order.workspaceId } });
    return {
      success: true,
      alreadyPaid: true,
      orderId: order.id,
      orderNumber: order.orderNumber,
      creditsGranted: order.creditsToGrant,
      availableCredits: wallet?.availableCredits ?? 0,
    };
  }

  const idempotencyKey = `checkout-grant-${order.id}-${razorpayPaymentId}`;

  // 3. Grant credits atomically to wallet ledger
  const grantResult = await grantCreditsFromPayment({
    workspaceId: order.workspaceId,
    orderId: order.id,
    paymentId: razorpayPaymentId,
    creditsToGrant: order.creditsToGrant,
    idempotencyKey,
    description: `Purchased ${order.creditsToGrant} credits via Order ${order.orderNumber} (${razorpayPaymentId})`,
  });

  // 4. Update the payment that matches this signed Razorpay order
  await prisma.payment.update({
    where: { id: matchedPayment.id },
    data: {
      status: 'paid',
      providerPaymentId: razorpayPaymentId,
      paidAt: new Date(),
      rawMetadata: JSON.stringify({ razorpayOrderId, razorpayPaymentId, verifiedAt: new Date() }),
    },
  });

  if (grantResult.alreadyProcessed) {
    await activatePaidSubscription(order);
    return {
      success: true,
      alreadyPaid: true,
      orderId: order.id,
      orderNumber: order.orderNumber,
      creditsGranted: order.creditsToGrant,
      availableCredits: grantResult.availableCredits,
    };
  }

  // 5. Generate Tax Invoice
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

  await activatePaidSubscription(order);

  return {
    success: true,
    orderId: order.id,
    orderNumber: order.orderNumber,
    creditsGranted: order.creditsToGrant,
    availableCredits: grantResult.availableCredits,
  };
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

  const paidAmount = paymentEntity?.amount;
  if (paidAmount !== order.totalMinor || payment.amountMinor !== order.totalMinor) {
    throw new Error('Paid amount does not match order total.');
  }

  // Idempotency: If order is already paid, do not grant credits again!
  if (order.status === 'paid') {
    await activatePaidSubscription(order);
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

  if (grantResult.alreadyProcessed) {
    await activatePaidSubscription(order);
    return {
      success: true,
      alreadyPaid: true,
      orderId: order.id,
      creditsGranted: order.creditsToGrant,
      availableCredits: grantResult.availableCredits,
    };
  }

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

  await activatePaidSubscription(order);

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
