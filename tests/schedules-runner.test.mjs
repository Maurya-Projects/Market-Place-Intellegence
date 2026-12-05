import test from 'node:test';
import assert from 'node:assert/strict';
import { prisma } from '../src/lib/prisma.ts';
import {
  computeNextRunAt,
  failStaleRunningJobs,
  runDueSchedules,
  runScheduleNow,
  SCHEDULE_AUTO_RUN,
} from '../src/lib/schedules/runner.ts';

test('computeNextRunAt advances 6h, daily, and weekly deterministically', () => {
  const base = new Date('2026-12-01T10:00:00Z');
  assert.equal(computeNextRunAt('6h', base).toISOString(), '2026-12-01T16:00:00.000Z');
  assert.equal(computeNextRunAt('daily', base).toISOString(), '2026-12-02T10:00:00.000Z');
  assert.equal(computeNextRunAt('weekly', base).toISOString(), '2026-12-08T10:00:00.000Z');
});

test('automatic due runs stay off and do not fetch', async () => {
  assert.equal(SCHEDULE_AUTO_RUN, false);
  assert.deepEqual(await runDueSchedules(), []);
});

test('runScheduleNow pauses on insufficient credits and cap exceeded without negative balance', async () => {
  const stamp = Date.now();
  const user = await prisma.user.findFirst();
  assert.ok(user);

  const ws = await prisma.workspace.create({
    data: {
      name: `Schedule Test WS ${stamp}`,
      slug: `sched-ws-${stamp}`,
      ownerUserId: user.id,
      wallet: { create: { availableCredits: 2, reservedCredits: 0 } },
      pincodes: { create: { pincode: '560001', label: 'Default', isDefault: true } },
    },
  });

  try {
    const prod = await prisma.product.create({
      data: {
        workspaceId: ws.id,
        marketplace: 'AMAZON_IN',
        identifier: `B0SCH${String(stamp).slice(-5)}`,
        title: 'Sample Scheduled SKU',
        brand: 'SampleBrand',
        productType: 'own',
        status: 'active',
        createdBy: user.id,
      },
    });

    const schedLowWallet = await prisma.scrapeSchedule.create({
      data: {
        workspaceId: ws.id,
        createdBy: user.id,
        name: 'Daily Amazon Watch',
        frequency: 'daily',
        marketplace: 'AMAZON_IN',
        targetMode: 'own',
        pincodesJson: JSON.stringify(['560001']),
        includeReviews: false,
        monthlyCreditCap: 500,
        creditsSpentThisMonth: 0,
        status: 'active',
        nextRunAt: new Date(Date.now() - 60000),
      },
    });

    let dispatched = false;
    const lowRes = await runScheduleNow(schedLowWallet.id, ws.id, user.id, {
      queueJob: async () => {
        dispatched = true;
        return { id: 'job_mock_should_not_run' };
      },
    });

    assert.equal(lowRes.ran, false);
    assert.equal(lowRes.reason, 'insufficient_credits');
    assert.equal(dispatched, false);

    const updatedSched1 = await prisma.scrapeSchedule.findUnique({ where: { id: schedLowWallet.id } });
    assert.equal(updatedSched1?.status, 'paused_insufficient_credits');

    const walletCheck = await prisma.wallet.findUnique({ where: { workspaceId: ws.id } });
    assert.equal(walletCheck?.availableCredits, 2);

    // Top up wallet, test monthlyCreditCap exceeded
    await prisma.wallet.update({ where: { workspaceId: ws.id }, data: { availableCredits: 100 } });
    const schedCap = await prisma.scrapeSchedule.create({
      data: {
        workspaceId: ws.id,
        createdBy: user.id,
        name: 'Capped Schedule',
        frequency: '6h',
        marketplace: 'AMAZON_IN',
        targetMode: 'own',
        pincodesJson: JSON.stringify(['560001']),
        includeReviews: false,
        monthlyCreditCap: 10,
        creditsSpentThisMonth: 8,
        status: 'active',
        nextRunAt: new Date(Date.now() - 60000),
      },
    });

    const capRes = await runScheduleNow(schedCap.id, ws.id, user.id, {
      queueJob: async () => ({ id: 'job_should_not_run' }),
    });
    assert.equal(capRes.ran, false);
    assert.equal(capRes.reason, 'cap_reached');
    const updatedSched2 = await prisma.scrapeSchedule.findUnique({ where: { id: schedCap.id } });
    assert.equal(updatedSched2?.status, 'paused_cap_reached');

    // Happy path with cap headroom + sufficient credits (using injected stub queueJob)
    await prisma.scrapeSchedule.update({
      where: { id: schedCap.id },
      data: { status: 'active', monthlyCreditCap: 100, creditsSpentThisMonth: 0 },
    });
    const okRes = await runScheduleNow(schedCap.id, ws.id, user.id, {
      queueJob: async () => ({ id: `job_sched_ok_${stamp}` }),
    });
    assert.equal(okRes.ran, true);
    assert.equal(okRes.jobId, `job_sched_ok_${stamp}`);
    assert.equal(okRes.creditsEstimated, 5);

    const updatedSched3 = await prisma.scrapeSchedule.findUnique({ where: { id: schedCap.id } });
    assert.equal(updatedSched3?.creditsSpentThisMonth, 5);
    assert.equal(updatedSched3?.lastJobId, `job_sched_ok_${stamp}`);
    assert.ok(prod.id);

    const clock = await prisma.scrapeSchedule.create({
      data: {
        workspaceId: ws.id,
        createdBy: user.id,
        name: 'Clock window',
        frequency: 'daily',
        marketplace: 'AMAZON_IN',
        targetMode: 'own',
        pincodesJson: JSON.stringify(['560001']),
        scheduledTimesJson: JSON.stringify(['09:00']),
        timezone: 'Asia/Kolkata',
        includeReviews: false,
        monthlyCreditCap: 500,
        maxCreditsPerRun: 100000,
        status: 'active',
        nextRunAt: new Date('2026-10-14T00:00:00.000Z'),
      },
    });

    const outside = await runScheduleNow(clock.id, ws.id, user.id, {
      respectSchedule: true,
      now: new Date('2026-10-13T03:45:00.000Z'),
      queueJob: async () => {
        throw new Error('clock window should not queue');
      },
    });
    assert.equal(outside.ran, false);
    assert.equal(outside.reason, 'notDue');

    const inside = await runScheduleNow(clock.id, ws.id, user.id, {
      respectSchedule: true,
      now: new Date('2026-10-13T03:30:00.000Z'),
      queueJob: async () => ({ id: `job_clock_${stamp}` }),
    });
    assert.equal(inside.ran, true);
    assert.equal(inside.jobId, `job_clock_${stamp}`);

    const manual = await runScheduleNow(clock.id, ws.id, user.id, {
      now: new Date('2026-10-13T03:45:00.000Z'),
      queueJob: async () => ({ id: `job_manual_${stamp}` }),
    });
    assert.equal(manual.ran, true);

    const stale = await prisma.scrapeJob.create({
      data: {
        id: `job_stale_${stamp}`,
        workspaceId: ws.id,
        createdBy: user.id,
        status: 'running',
        startedAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
        creditsEstimated: 0,
      },
    });
    const closed = await failStaleRunningJobs(new Date(), ws.id);
    assert.ok(closed >= 1);
    const reloaded = await prisma.scrapeJob.findUnique({ where: { id: stale.id } });
    assert.equal(reloaded?.status, 'failed');
  } finally {
    await prisma.workspace.delete({ where: { id: ws.id } });
    await prisma.$disconnect();
  }
});
