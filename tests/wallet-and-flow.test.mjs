import test from 'node:test';
import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
import {
  atomicReserveCredits,
  atomicSettleAndRelease,
  grantCreditsFromPayment,
  InsufficientCreditsError,
} from '../src/lib/billing/wallet.ts';
import {
  verifyRazorpaySignature,
  verifyRazorpayPaymentSignature,
  verifyAndConfirmCheckoutPayment,
  generateSandboxWebhookPayload,
  processVerifiedPaymentWebhook,
} from '../src/lib/payments/razorpay.ts';
import crypto from 'crypto';
import { calculateScrapeQuote } from '../src/lib/quotes/quote-engine.ts';
import { defaultScraperProvider } from '../src/lib/scraper/adapter.ts';

const prisma = new PrismaClient();

test('MarketPulse AI Financial & Core Architecture Test Suite', async (t) => {
  // Find or create test workspace
  const workspace = await prisma.workspace.findFirst({
    include: { wallet: true },
  });
  assert.ok(workspace, 'Workspace must exist for testing');

  await t.test('1. Razorpay Signature Verification & Tampering Rejection', () => {
    const { rawBody, signature } = generateSandboxWebhookPayload('order_test_123', 19900);
    assert.strictEqual(verifyRazorpaySignature(rawBody, signature), true, 'Valid signature must verify');

    // Tampered payload
    const tampered = rawBody.replace('19900', '999900');
    assert.strictEqual(verifyRazorpaySignature(tampered, signature), false, 'Tampered payload must be rejected');

    // Invalid signature
    assert.strictEqual(verifyRazorpaySignature(rawBody, 'invalid_sig'), false, 'Bogus signature must be rejected');
  });

  await t.test('2. Atomic Wallet Reservation & Overspending Protection', async () => {
    const initialWallet = await prisma.wallet.findUnique({ where: { workspaceId: workspace.id } });
    const startingCredits = initialWallet.availableCredits;

    const testJobId = `job_test_${Date.now()}`;
    const creditsToReserve = 20;

    // Reserve 20 credits
    const res = await atomicReserveCredits({
      workspaceId: workspace.id,
      jobId: testJobId,
      creditsRequired: creditsToReserve,
      idempotencyKey: `idemp-res-${testJobId}`,
      createdBy: 'test_runner',
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.availableCredits, startingCredits - creditsToReserve);

    // Verify overspending rejection
    await assert.rejects(
      async () => {
        await atomicReserveCredits({
          workspaceId: workspace.id,
          jobId: `job_overspend_${Date.now()}`,
          creditsRequired: startingCredits + 999999, // Impossible amount
          idempotencyKey: `idemp-overspend-${Date.now()}`,
          createdBy: 'test_runner',
        });
      },
      InsufficientCreditsError,
      'Should throw InsufficientCreditsError when requesting more than available balance'
    );
  });

  await t.test('3. Scrape Settlement & Release (Zero Charge on Failed Fetch)', async () => {
    const testJobId = `job_settle_${Date.now()}`;
    const totalReserved = 50;

    // First reserve 50
    await atomicReserveCredits({
      workspaceId: workspace.id,
      jobId: testJobId,
      creditsRequired: totalReserved,
      idempotencyKey: `idemp-test-${testJobId}`,
      createdBy: 'test_runner',
    });

    // Suppose out of 50 reserved credits, only 20 credits of work succeeded, 30 failed
    const settled = await atomicSettleAndRelease({
      workspaceId: workspace.id,
      jobId: testJobId,
      actualCreditsToSettle: 20,
      totalReserved: 50,
      reason: '30 credits released due to failed targets',
    });

    assert.strictEqual(settled.creditsSettled, 20);
    assert.strictEqual(settled.creditsReleased, 30);

    // Verify ledger contains both settlement and release entries
    const ledgerEntries = await prisma.creditLedger.findMany({
      where: { referenceId: testJobId },
    });

    const hasReservation = ledgerEntries.some((e) => e.entryType === 'reservation');
    const hasSettlement = ledgerEntries.some((e) => e.entryType === 'settlement' && e.amount === -20);
    const hasRelease = ledgerEntries.some((e) => e.entryType === 'release' && e.amount === 30);

    assert.strictEqual(hasReservation, true, 'Ledger must have reservation entry');
    assert.strictEqual(hasSettlement, true, 'Ledger must have settlement entry for 20');
    assert.strictEqual(hasRelease, true, 'Ledger must have release entry for 30');
  });

  await t.test('4. Webhook Idempotency: Duplicate Webhooks Must Never Grant Twice', async () => {
    // Create an internal order
    const order = await prisma.order.create({
      data: {
        workspaceId: workspace.id,
        orderNumber: `TEST-ORD-${Date.now()}`,
        orderType: 'credit_pack',
        status: 'pending_payment',
        subtotalMinor: 19900,
        taxMinor: 3582,
        totalMinor: 23482,
        creditsToGrant: 100,
        idempotencyKey: `test-ord-key-${Date.now()}`,
      },
    });

    const providerOrderId = `test_p_order_${Date.now()}`;
    await prisma.payment.create({
      data: {
        workspaceId: workspace.id,
        orderId: order.id,
        provider: 'razorpay',
        providerOrderId,
        status: 'created',
        amountMinor: 23482,
      },
    });

    const { payload, eventId } = generateSandboxWebhookPayload(providerOrderId, 23482);

    // First webhook delivery
    const firstResult = await processVerifiedPaymentWebhook(payload, eventId);
    assert.strictEqual(firstResult.success, true);
    assert.strictEqual(firstResult.creditsGranted, 100);

    const walletAfterFirst = await prisma.wallet.findUnique({ where: { workspaceId: workspace.id } });

    // Replay duplicate webhook delivery
    const secondResult = await processVerifiedPaymentWebhook(payload, eventId);
    assert.strictEqual(secondResult.alreadyPaid, true, 'Replayed webhook must be identified as already paid');

    const walletAfterSecond = await prisma.wallet.findUnique({ where: { workspaceId: workspace.id } });
    assert.strictEqual(
      walletAfterFirst.availableCredits,
      walletAfterSecond.availableCredits,
      'Wallet credits must NOT increase on duplicate webhook replay'
    );
  });

  await t.test('5. Quote Engine Target Deduplication & Accurate Calculation', async () => {
    // Test product targets with duplicates in input
    const demoUser = await prisma.user.findFirst();
    const targets = [
      { productId: 'p1', marketplace: 'AMAZON_IN', identifier: 'B0BDK62PDX', pincodes: ['560001', '110001'] },
      { productId: 'p1', marketplace: 'AMAZON_IN', identifier: 'B0BDK62PDX', pincodes: ['560001'] }, // Duplicate PIN 560001
      { productId: 'p2', marketplace: 'FLIPKART', identifier: 'SMWGR8F9PZ10QW8R', pincodes: ['560001'] },
    ];

    const quote = await calculateScrapeQuote({
      workspaceId: workspace.id,
      userId: demoUser.id,
      targets,
    });

    // Unique targets:
    // AMAZON: B0BDK62PDX:560001 (5 credits) + B0BDK62PDX:110001 (5 credits) = 10 credits
    // FLIPKART: SMWGR8F9PZ10QW8R:560001 (1 credit) = 1 credit
    // Total = 11 credits, Total unique targets = 3
    assert.strictEqual(quote.totalUniqueTargets, 3, 'Must deduplicate redundant targets');
    assert.strictEqual(quote.creditsRequired, 11, 'Cost must be exactly 11 credits');
  });

  await t.test('6. Scraper Identifier & Pincode Validation', () => {
    // Valid Amazon
    assert.strictEqual(defaultScraperProvider.validateTarget({ marketplace: 'AMAZON_IN', identifier: 'B0BDK62PDX', pincode: '560001' }).valid, true);
    // Invalid Amazon ASIN (too short)
    assert.strictEqual(defaultScraperProvider.validateTarget({ marketplace: 'AMAZON_IN', identifier: 'B01', pincode: '560001' }).valid, false);
    // Invalid Pincode (not 6 digits)
    assert.strictEqual(defaultScraperProvider.validateTarget({ marketplace: 'AMAZON_IN', identifier: 'B0BDK62PDX', pincode: '5600' }).valid, false);
    // Valid Flipkart
    assert.strictEqual(defaultScraperProvider.validateTarget({ marketplace: 'FLIPKART', identifier: 'SMWGR8F9PZ10QW8R', pincode: '110001' }).valid, true);
  });

  await t.test('7. Razorpay Checkout Signature Verification & Credit Confirmation', async () => {
    const order = await prisma.order.create({
      data: {
        workspaceId: workspace.id,
        orderNumber: `CHECKOUT-ORD-${Date.now()}`,
        orderType: 'credit_pack',
        status: 'pending_payment',
        subtotalMinor: 79900,
        taxMinor: 14382,
        totalMinor: 94282,
        creditsToGrant: 500,
        idempotencyKey: `idemp-chk-${Date.now()}`,
      },
    });

    const razorpayOrderId = `order_rzp_${Date.now()}`;
    const razorpayPaymentId = `pay_rzp_${Date.now()}`;
    await prisma.payment.create({
      data: {
        workspaceId: workspace.id,
        orderId: order.id,
        provider: 'razorpay',
        providerOrderId: razorpayOrderId,
        status: 'created',
        amountMinor: 94282,
      },
    });
    const secret = process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret_demo_987654321';

    const validSignature = crypto
      .createHmac('sha256', secret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    // Signature verification function test
    assert.strictEqual(
      verifyRazorpayPaymentSignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature: validSignature }),
      true,
      'Valid payment signature must verify'
    );
    assert.strictEqual(
      verifyRazorpayPaymentSignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature: 'bad_signature' }),
      false,
      'Invalid payment signature must fail'
    );

    // Confirm checkout payment on backend
    const confirmResult = await verifyAndConfirmCheckoutPayment({
      internalOrderId: order.id,
      workspaceId: workspace.id,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature: validSignature,
    });

    assert.strictEqual(confirmResult.success, true);
    assert.strictEqual(confirmResult.creditsGranted, 500);

    // Verify order marked paid in database
    const updatedOrder = await prisma.order.findUnique({ where: { id: order.id } });
    assert.strictEqual(updatedOrder.status, 'paid');

    // Verify invoice generated with 18% GST breakdown
    const invoice = await prisma.invoice.findFirst({ where: { orderId: order.id } });
    assert.ok(invoice, 'Tax invoice must be generated');
    assert.ok(invoice.taxBreakdownJson.includes('18% GST'));
  });

  await t.test('8. Checkout signature cannot grant a different order', async () => {
    const stamp = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const cheapProviderOrderId = `order_cheap_${stamp}`;
    const paidProviderOrderId = `order_paid_${stamp}`;
    const razorpayPaymentId = `pay_mismatch_${stamp}`;

    const cheapOrder = await prisma.order.create({
      data: {
        workspaceId: workspace.id,
        orderNumber: `CHEAP-${stamp}`,
        orderType: 'credit_pack',
        status: 'pending_payment',
        subtotalMinor: 10000,
        taxMinor: 1800,
        totalMinor: 11800,
        creditsToGrant: 10,
        idempotencyKey: `cheap-${stamp}`,
      },
    });
    const targetOrder = await prisma.order.create({
      data: {
        workspaceId: workspace.id,
        orderNumber: `TARGET-${stamp}`,
        orderType: 'credit_pack',
        status: 'pending_payment',
        subtotalMinor: 20000,
        taxMinor: 3600,
        totalMinor: 23600,
        creditsToGrant: 25,
        idempotencyKey: `target-${stamp}`,
      },
    });
    await prisma.payment.create({
      data: {
        workspaceId: workspace.id,
        orderId: cheapOrder.id,
        provider: 'razorpay',
        providerOrderId: cheapProviderOrderId,
        status: 'created',
        amountMinor: 11800,
      },
    });
    await prisma.payment.create({
      data: {
        workspaceId: workspace.id,
        orderId: targetOrder.id,
        provider: 'razorpay',
        providerOrderId: paidProviderOrderId,
        status: 'created',
        amountMinor: 23600,
      },
    });

    const secret = process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret_demo_987654321';
    const signatureForCheapOrder = crypto
      .createHmac('sha256', secret)
      .update(`${cheapProviderOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    const walletBefore = await prisma.wallet.findUnique({ where: { workspaceId: workspace.id } });

    await assert.rejects(
      () => verifyAndConfirmCheckoutPayment({
        internalOrderId: targetOrder.id,
        workspaceId: workspace.id,
        razorpayOrderId: cheapProviderOrderId,
        razorpayPaymentId,
        razorpaySignature: signatureForCheapOrder,
      }),
      /Payment does not match this order/
    );

    const targetAfter = await prisma.order.findUnique({ where: { id: targetOrder.id } });
    const walletAfter = await prisma.wallet.findUnique({ where: { workspaceId: workspace.id } });
    assert.strictEqual(targetAfter.status, 'pending_payment');
    assert.strictEqual(walletAfter.availableCredits, walletBefore.availableCredits);
  });

  await t.test('9. Same order is granted once even with checkout and webhook keys', async () => {
    const stamp = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const order = await prisma.order.create({
      data: {
        workspaceId: workspace.id,
        orderNumber: `ONCE-${stamp}`,
        orderType: 'credit_pack',
        status: 'pending_payment',
        subtotalMinor: 10000,
        taxMinor: 1800,
        totalMinor: 11800,
        creditsToGrant: 40,
        idempotencyKey: `once-${stamp}`,
      },
    });

    const walletBefore = await prisma.wallet.findUnique({ where: { workspaceId: workspace.id } });
    const first = await grantCreditsFromPayment({
      workspaceId: workspace.id,
      orderId: order.id,
      creditsToGrant: 40,
      idempotencyKey: `checkout-grant-${order.id}`,
    });
    const second = await grantCreditsFromPayment({
      workspaceId: workspace.id,
      orderId: order.id,
      creditsToGrant: 40,
      idempotencyKey: `webhook-grant-${order.id}`,
    });

    const walletAfter = await prisma.wallet.findUnique({ where: { workspaceId: workspace.id } });
    assert.strictEqual(first.success, true);
    assert.notStrictEqual(first.alreadyProcessed, true);
    assert.strictEqual(second.alreadyProcessed, true);
    assert.strictEqual(walletAfter.availableCredits, walletBefore.availableCredits + 40);
  });

  await t.test('10. Webhook with a mismatched amount does not grant credits', async () => {
    const stamp = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const order = await prisma.order.create({
      data: {
        workspaceId: workspace.id,
        orderNumber: `AMT-${stamp}`,
        orderType: 'credit_pack',
        status: 'pending_payment',
        subtotalMinor: 19900,
        taxMinor: 3582,
        totalMinor: 23482,
        creditsToGrant: 100,
        idempotencyKey: `amt-${stamp}`,
      },
    });
    const providerOrderId = `test_amt_order_${stamp}`;
    await prisma.payment.create({
      data: {
        workspaceId: workspace.id,
        orderId: order.id,
        provider: 'razorpay',
        providerOrderId,
        status: 'created',
        amountMinor: 23482,
      },
    });

    const walletBefore = await prisma.wallet.findUnique({ where: { workspaceId: workspace.id } });
    const { payload, eventId } = generateSandboxWebhookPayload(providerOrderId, 100);

    await assert.rejects(
      () => processVerifiedPaymentWebhook(payload, eventId),
      /Paid amount does not match order total/
    );

    const orderAfter = await prisma.order.findUnique({ where: { id: order.id } });
    const walletAfter = await prisma.wallet.findUnique({ where: { workspaceId: workspace.id } });
    assert.strictEqual(orderAfter.status, 'pending_payment');
    assert.strictEqual(walletAfter.availableCredits, walletBefore.availableCredits);
  });
});

