import test from 'node:test';
import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
import { atomicReserveCredits, InsufficientCreditsError } from '../src/lib/billing/wallet.ts';

const prisma = new PrismaClient();

test('concurrent reserves cannot overspend available credits', async () => {
  const stamp = Date.now();
  const workspace = await prisma.workspace.create({
    data: {
      name: `Race WS ${stamp}`,
      slug: `race-ws-${stamp}`,
      ownerUserId: '00000000-0000-0000-0000-000000000001',
      wallet: {
        create: {
          availableCredits: 100,
          reservedCredits: 0,
        },
      },
    },
  });

  try {
    const attempts = Array.from({ length: 10 }, (_, i) =>
      atomicReserveCredits({
        workspaceId: workspace.id,
        jobId: `race_job_${stamp}_${i}`,
        creditsRequired: 40,
        idempotencyKey: `race-reserve-${stamp}-${i}`,
        createdBy: 'test:concurrent',
      }).then(
        (ok) => ({ ok: true, ...ok }),
        (err) => ({ ok: false, err })
      )
    );

    const results = await Promise.all(attempts);
    const succeeded = results.filter((r) => r.ok);
    const failed = results.filter((r) => !r.ok);

    // 100 credits / 40 each => at most 2 successes
    assert.ok(succeeded.length <= 2, `expected <=2 successes, got ${succeeded.length}`);
    assert.equal(succeeded.length + failed.length, 10);
    assert.ok(
      failed.every((r) => r.err instanceof InsufficientCreditsError || r.err?.name === 'InsufficientCreditsError'),
      'failures must be insufficient credits'
    );

    const wallet = await prisma.wallet.findUnique({ where: { workspaceId: workspace.id } });
    assert.ok(wallet);
    assert.equal(wallet.availableCredits + wallet.reservedCredits, 100);
    assert.equal(wallet.reservedCredits, succeeded.length * 40);
    assert.ok(wallet.availableCredits >= 0);
  } finally {
    await prisma.creditLedger.deleteMany({ where: { workspaceId: workspace.id } });
    await prisma.creditReservation.deleteMany({ where: { workspaceId: workspace.id } });
    await prisma.wallet.deleteMany({ where: { workspaceId: workspace.id } });
    await prisma.workspace.delete({ where: { id: workspace.id } }).catch(() => {});
    await prisma.$disconnect();
  }
});
