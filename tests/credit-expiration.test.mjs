import test from 'node:test';
import assert from 'node:assert/strict';
import { prisma } from '../src/lib/prisma.ts';
import { checkAndExpireCredits, getWalletSummary } from '../src/lib/billing/wallet.ts';

test('Auto credit expiration after 1 month (30 days) FIFO accounting', async () => {
  // 1. Create a dummy test workspace & wallet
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
      availableCredits: 1000,
      reservedCredits: 0,
    },
  });

  try {
    // 2. Insert an old grant 40 days ago (+1000 credits)
    const fortyDaysAgo = new Date(Date.now() - 40 * 24 * 60 * 60 * 1000);
    await prisma.creditLedger.create({
      data: {
        workspaceId: ws.id,
        walletId: wallet.id,
        entryType: 'purchase',
        amount: 1000,
        balanceAfter: 1000,
        referenceType: 'test_order',
        referenceId: 'test_old_grant_1',
        idempotencyKey: `test_old_grant_${Date.now()}`,
        description: 'Old credit purchase from 40 days ago',
        createdBy: 'test',
        createdAt: fortyDaysAgo,
      },
    });

    // 3. User spent 300 credits 10 days ago (so 700 of the 1000 old credits remain unconsumed)
    const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    await prisma.creditLedger.create({
      data: {
        workspaceId: ws.id,
        walletId: wallet.id,
        entryType: 'settlement',
        amount: -300,
        balanceAfter: 700,
        referenceType: 'test_job',
        referenceId: 'test_job_1',
        idempotencyKey: `test_job_${Date.now()}`,
        description: 'Settled job scrape',
        createdBy: 'test',
        createdAt: tenDaysAgo,
      },
    });

    // Update wallet available to reflect the 700
    await prisma.wallet.update({
      where: { id: wallet.id },
      data: { availableCredits: 700 },
    });

    // 4. Run credit expiration check
    const expireResult = await checkAndExpireCredits(ws.id);

    // 700 credits should have expired because they are from 40 days ago (> 30 days) and were never spent
    assert.equal(expireResult.expired, 700, 'Expected exactly 700 old unused credits to expire');
    assert.equal(expireResult.availableCredits, 0, 'Available credits after expiring should be 0');

    // 5. Verify the immutable ledger record was created
    const expLedger = await prisma.creditLedger.findFirst({
      where: {
        workspaceId: ws.id,
        entryType: 'expiration',
      },
    });
    assert.ok(expLedger, 'Expected an expiration ledger entry to exist');
    assert.equal(expLedger.amount, -700);
    assert.equal(expLedger.referenceType, 'monthly_credit_expiration');

    // 6. Running a second time should expire 0 (idempotent, no double expiration)
    const secondCheck = await checkAndExpireCredits(ws.id);
    assert.equal(secondCheck.expired, 0, 'Second expiration sweep should expire 0 credits');

  } finally {
    // Cleanup test workspace
    await prisma.workspace.delete({ where: { id: ws.id } });
  }
});
