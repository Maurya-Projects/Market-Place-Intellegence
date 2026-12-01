import test from 'node:test';
import assert from 'node:assert/strict';
import { prisma } from '../src/lib/prisma.ts';
import { checkAndExpireCredits } from '../src/lib/billing/wallet.ts';

test('Auto credit expiration expires promo/subscription credits after 30 days and never touches purchased packs', async () => {
  const ws = await prisma.workspace.create({
    data: {
      name: `Test Expiration Workspace ${Date.now()}`,
      slug: `test-exp-${Date.now()}`,
      ownerUserId: '00000000-0000-0000-0000-000000000001',
    },
  });

  const wallet = await prisma.wallet.create({
    data: {
      workspaceId: ws.id,
      availableCredits: 1200,
      reservedCredits: 0,
    },
  });

  try {
    const fortyDaysAgo = new Date(Date.now() - 40 * 24 * 60 * 60 * 1000);

    // 1. Old promotional grant (+1000 credits, 40 days ago -> expirable)
    await prisma.creditLedger.create({
      data: {
        workspaceId: ws.id,
        walletId: wallet.id,
        entryType: 'promotional_grant',
        amount: 1000,
        balanceAfter: 1000,
        referenceType: 'promotional_grant',
        referenceId: 'promo_old_1',
        idempotencyKey: `test_old_promo_${Date.now()}`,
        description: 'Old promo grant from 40 days ago',
        createdBy: 'test',
        createdAt: fortyDaysAgo,
      },
    });

    // 2. Old purchased credit pack (+500 credits, 40 days ago -> MUST NEVER EXPIRE)
    await prisma.creditLedger.create({
      data: {
        workspaceId: ws.id,
        walletId: wallet.id,
        entryType: 'purchase',
        amount: 500,
        balanceAfter: 1500,
        referenceType: 'test_order',
        referenceId: 'test_old_purchase_1',
        idempotencyKey: `test_old_purchase_${Date.now()}`,
        description: 'Old purchased credit pack from 40 days ago',
        createdBy: 'test',
        createdAt: fortyDaysAgo,
      },
    });

    // 3. User spent 300 credits 10 days ago (consumed from promo grant first -> 700 promo left + 500 purchased = 1200)
    const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    await prisma.creditLedger.create({
      data: {
        workspaceId: ws.id,
        walletId: wallet.id,
        entryType: 'settlement',
        amount: -300,
        balanceAfter: 1200,
        referenceType: 'test_job',
        referenceId: 'test_job_1',
        idempotencyKey: `test_job_${Date.now()}`,
        description: 'Settled job scrape',
        createdBy: 'test',
        createdAt: tenDaysAgo,
      },
    });

    // Run credit expiration sweep
    const expireResult = await checkAndExpireCredits(ws.id);

    // Only the 700 unconsumed promo credits expire; all 500 purchased credits stay untouched!
    assert.equal(expireResult.expired, 700, 'Expected only unconsumed promo credits (700) to expire');
    assert.equal(expireResult.availableCredits, 500, 'Purchased credits (500) must never expire');

    const expLedger = await prisma.creditLedger.findFirst({
      where: { workspaceId: ws.id, entryType: 'expiration' },
    });
    assert.ok(expLedger, 'Expected an expiration ledger entry to exist');
    assert.equal(expLedger.amount, -700);
    assert.equal(expLedger.referenceType, 'monthly_credit_expiration');

    // Second sweep must be idempotent (0 more expired)
    const secondCheck = await checkAndExpireCredits(ws.id);
    assert.equal(secondCheck.expired, 0);
    assert.equal(secondCheck.availableCredits, 500);
  } finally {
    await prisma.workspace.delete({ where: { id: ws.id } });
    await prisma.$disconnect();
  }
});
