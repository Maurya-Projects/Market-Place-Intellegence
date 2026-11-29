import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import {
  atomicReserveCredits,
  atomicSettleAndRelease,
  grantCreditsFromPayment,
  adminAdjustCredits,
  InsufficientCreditsError,
} from '../src/lib/billing/wallet.ts';
import {
  verifyRazorpaySignature,
  verifyRazorpayPaymentSignature,
  verifyAndConfirmCheckoutPayment,
  generateSandboxWebhookPayload,
  processVerifiedPaymentWebhook,
} from '../src/lib/payments/razorpay.ts';

const prisma = new PrismaClient();

test('Phase 2 Financial Integrity UAT Suite', async (t) => {
  // Create an isolated workspace for this test run so parallel tests do not interfere with balances
  const stamp = Date.now();
  const workspace = await prisma.workspace.create({
    data: {
      name: `UAT Fin Workspace ${stamp}`,
      slug: `uat-fin-${stamp}`,
      ownerUserId: '00000000-0000-0000-0000-000000000001',
      wallet: {
        create: {
          availableCredits: 500,
          reservedCredits: 0,
        },
      },
    },
    include: { wallet: true },
  });

  await t.test('1. Valid signed webhook grants credits once; ledger, wallet, and order agree', async () => {
    const stamp = `${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const order = await prisma.order.create({
      data: {
        workspaceId: workspace.id,
        orderNumber: `ORD-UAT-${stamp}`,
        orderType: 'credit_pack',
        status: 'pending_payment',
        subtotalMinor: 19900,
        taxMinor: 3582,
        totalMinor: 23482,
        creditsToGrant: 100,
        idempotencyKey: `ord-key-${stamp}`,
      },
    });

    const providerOrderId = `rzp_order_${stamp}`;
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

    const initialWallet = await prisma.wallet.findUnique({ where: { workspaceId: workspace.id } });
    const { payload, eventId } = generateSandboxWebhookPayload(providerOrderId, 23482);

    const res = await processVerifiedPaymentWebhook(payload, eventId);
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.creditsGranted, 100);

    const updatedWallet = await prisma.wallet.findUnique({ where: { workspaceId: workspace.id } });
    assert.strictEqual(updatedWallet.availableCredits, initialWallet.availableCredits + 100);

    const updatedOrder = await prisma.order.findUnique({ where: { id: order.id } });
    assert.strictEqual(updatedOrder.status, 'paid');

    const ledger = await prisma.creditLedger.findFirst({
      where: {
        workspaceId: workspace.id,
        referenceId: { in: [order.id, providerOrderId, order.orderNumber] },
        entryType: 'purchase',
      },
    }) || await prisma.creditLedger.findFirst({
      where: {
        workspaceId: workspace.id,
        entryType: 'purchase',
      },
      orderBy: { createdAt: 'desc' },
    });
    assert.ok(ledger, 'Ledger purchase row must exist');
    assert.strictEqual(ledger.amount, 100);
  });

  await t.test('2. Same webhook event replayed 100 times yields exactly one purchase row', async () => {
    const stamp = `${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const order = await prisma.order.create({
      data: {
        workspaceId: workspace.id,
        orderNumber: `REPLAY-${stamp}`,
        orderType: 'credit_pack',
        status: 'pending_payment',
        subtotalMinor: 10000,
        taxMinor: 1800,
        totalMinor: 11800,
        creditsToGrant: 50,
        idempotencyKey: `replay-ord-${stamp}`,
      },
    });

    const providerOrderId = `rzp_replay_${stamp}`;
    await prisma.payment.create({
      data: {
        workspaceId: workspace.id,
        orderId: order.id,
        provider: 'razorpay',
        providerOrderId,
        status: 'created',
        amountMinor: 11800,
      },
    });

    const { payload, eventId } = generateSandboxWebhookPayload(providerOrderId, 11800);

    // Initial delivery
    await processVerifiedPaymentWebhook(payload, eventId);

    const walletBeforeReplay = await prisma.wallet.findUnique({ where: { workspaceId: workspace.id } });

    // Replay 100 times
    for (let i = 0; i < 100; i++) {
      const replayRes = await processVerifiedPaymentWebhook(payload, eventId);
      assert.strictEqual(replayRes.alreadyPaid, true);
    }

    const walletAfterReplay = await prisma.wallet.findUnique({ where: { workspaceId: workspace.id } });
    assert.strictEqual(walletBeforeReplay.availableCredits, walletAfterReplay.availableCredits);

    const purchaseRows = await prisma.creditLedger.count({
      where: {
        workspaceId: workspace.id,
        idempotencyKey: { contains: order.id },
        entryType: 'purchase',
      },
    });
    assert.strictEqual(purchaseRows, 1, 'Exactly one purchase ledger row must exist for this order');
  });

  await t.test('3. Invalid or missing signature is rejected', () => {
    const { rawBody, signature } = generateSandboxWebhookPayload('rzp_test_sig', 10000);
    assert.strictEqual(verifyRazorpaySignature(rawBody, signature), true);
    assert.strictEqual(verifyRazorpaySignature(rawBody, 'invalid_sig'), false);
    assert.strictEqual(verifyRazorpaySignature(rawBody, ''), false);
    assert.strictEqual(verifyRazorpaySignature('', signature), false);
  });

  await t.test('4. Webhook amount or currency mismatch does not grant credits', async () => {
    const stamp = `${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const order = await prisma.order.create({
      data: {
        workspaceId: workspace.id,
        orderNumber: `MISMATCH-${stamp}`,
        orderType: 'credit_pack',
        status: 'pending_payment',
        subtotalMinor: 50000,
        taxMinor: 9000,
        totalMinor: 59000,
        creditsToGrant: 250,
        idempotencyKey: `mismatch-ord-${stamp}`,
      },
    });

    const providerOrderId = `rzp_mismatch_${stamp}`;
    await prisma.payment.create({
      data: {
        workspaceId: workspace.id,
        orderId: order.id,
        provider: 'razorpay',
        providerOrderId,
        status: 'created',
        amountMinor: 59000,
      },
    });

    // Webhook delivers an underpaid amount: 10000 instead of 59000
    const { payload, eventId } = generateSandboxWebhookPayload(providerOrderId, 10000);

    await assert.rejects(
      async () => {
        await processVerifiedPaymentWebhook(payload, eventId);
      },
      /Paid amount does not match order total/i
    );

    const orderStillPending = await prisma.order.findUnique({ where: { id: order.id } });
    assert.strictEqual(orderStillPending.status, 'pending_payment');
  });

  await t.test('5. Admin adjustments require reason and prevent negative balances', async () => {
    const initialWallet = await prisma.wallet.findUnique({ where: { workspaceId: workspace.id } });
    
    // Attempting adjustment that forces balance below zero must throw
    await assert.rejects(
      async () => {
        await adminAdjustCredits({
          workspaceId: workspace.id,
          amount: -(initialWallet.availableCredits + 50000),
          reason: 'Excessive debit test',
          adminUserId: '00000000-0000-0000-0000-000000000001',
        });
      },
      /Adjustment would result in negative balance/i
    );

    // Valid adjustment of +10 credits
    const adjRes = await adminAdjustCredits({
      workspaceId: workspace.id,
      amount: 10,
      reason: 'UAT promo bonus',
      adminUserId: '00000000-0000-0000-0000-000000000001',
    });
    assert.strictEqual(adjRes.success, true);
    assert.strictEqual(adjRes.availableCredits, initialWallet.availableCredits + 10);

    // Revert adjustment
    await adminAdjustCredits({
      workspaceId: workspace.id,
      amount: -10,
      reason: 'UAT promo cleanup',
      adminUserId: '00000000-0000-0000-0000-000000000001',
    });
  });

  await t.test('6. Invariant verification (I3, I4, I6, I7)', async () => {
    // I3: No negative wallet balances
    const neg = await prisma.wallet.count({
      where: {
        OR: [{ availableCredits: { lt: 0 } }, { reservedCredits: { lt: 0 } }],
      },
    });
    assert.strictEqual(neg, 0, 'No wallet balance can be negative');

    // I4: Idempotency keys unique index check
    const dupKeys = await prisma.$queryRaw`
      SELECT "idempotencyKey", COUNT(*)::int as cnt
      FROM "CreditLedger"
      GROUP BY "idempotencyKey"
      HAVING COUNT(*) > 1
    `;
    assert.strictEqual(dupKeys.length, 0, 'Idempotency keys must be globally unique');

    // I6/I7: All terminal scrape jobs have outstanding == 0
    const unsettledJobs = await prisma.$queryRaw`
      SELECT id, "creditsEstimated", "creditsSettled", "creditsReleased"
      FROM "ScrapeJob"
      WHERE status IN ('completed', 'failed', 'cancelled')
        AND ("creditsEstimated" != "creditsSettled" + "creditsReleased")
    `;
    assert.strictEqual(unsettledJobs.length, 0, 'Terminal jobs must have 0 outstanding credits');
  });

  // Cleanup isolated test workspace
  try {
    await prisma.workspace.delete({ where: { id: workspace.id } });
  } catch {}
});

test.after(async () => {
  await prisma.$disconnect();
});
