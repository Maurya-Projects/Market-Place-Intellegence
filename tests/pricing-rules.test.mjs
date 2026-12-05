import test from 'node:test';
import assert from 'node:assert/strict';
import {
  averagePrice,
  buildDailySeries,
  classifyPriceAlert,
  criticalReviewPct,
  decideScheduleRun,
  expandSyncWorkItems,
  isMarketplaceSyncDue,
  isValidListingIdentifier,
  priceDelta,
  resolveCompetitorBrand,
  shouldStopForCreditCap,
  syncRunStatus,
  trimWorkToCreditCap,
} from '../src/lib/marketplace/pricing-rules.ts';

const timezone = 'Asia/Kolkata';

function isDue({ lastStartedAt, now, scheduledTimes, syncFrequencyHours }) {
  return isMarketplaceSyncDue({
    lastStartedAt,
    now,
    scheduledTimes,
    syncFrequencyHours,
    timezone,
  });
}

test('without scheduled times the frequency gap decides, with one window of slack', () => {
  assert.equal(isDue({ lastStartedAt: null, now: '2026-10-13T03:30:00.000Z', scheduledTimes: [], syncFrequencyHours: 12 }), true);
  assert.equal(isDue({ lastStartedAt: '2026-10-13T02:30:00.000Z', now: '2026-10-13T03:30:00.000Z', scheduledTimes: [], syncFrequencyHours: 12 }), false);
  assert.equal(isDue({ lastStartedAt: '2026-10-12T15:30:20.000Z', now: '2026-10-13T03:30:05.000Z', scheduledTimes: [], syncFrequencyHours: 12 }), true);
});

test('a scheduled time is due only inside its 15 minute window', () => {
  assert.equal(isDue({ lastStartedAt: null, now: '2026-10-13T03:30:00.000Z', scheduledTimes: ['09:00'], syncFrequencyHours: 24 }), true);
  assert.equal(isDue({ lastStartedAt: null, now: '2026-10-13T03:45:00.000Z', scheduledTimes: ['09:00'], syncFrequencyHours: 24 }), false);
});

test('cron jitter does not skip the next day scheduled run', () => {
  assert.equal(
    isDue({
      lastStartedAt: '2026-10-12T03:30:20.000Z',
      now: '2026-10-13T03:30:05.000Z',
      scheduledTimes: ['09:00'],
      syncFrequencyHours: 24,
    }),
    true
  );
});

test('every scheduled time runs even when the frequency is longer than the gap', () => {
  assert.equal(
    isDue({
      lastStartedAt: '2026-10-13T03:30:10.000Z',
      now: '2026-10-13T12:30:02.000Z',
      scheduledTimes: ['09:00', '18:00'],
      syncFrequencyHours: 12,
    }),
    true
  );
});

test('a run that already started in this window is not repeated', () => {
  assert.equal(
    isDue({
      lastStartedAt: '2026-10-13T03:30:10.000Z',
      now: '2026-10-13T03:40:00.000Z',
      scheduledTimes: ['09:00'],
      syncFrequencyHours: 24,
    }),
    false
  );
  assert.equal(
    isDue({
      lastStartedAt: '2026-10-13T03:29:00.000Z',
      now: '2026-10-13T03:30:01.000Z',
      scheduledTimes: ['09:00'],
      syncFrequencyHours: 24,
    }),
    true
  );
});

test('listing ids are normalized and channel-shaped', () => {
  assert.equal(isValidListingIdentifier('AMAZON_IN', 'b0cq59pp8q'), true);
  assert.equal(isValidListingIdentifier('FLIPKART', 'BEMGTFZNAHH9AAUN'), true);
  assert.equal(isValidListingIdentifier('FLIPKART', 'SHORT'), false);
});

test('work items scrape each competitor and our listing once per pincode', () => {
  const items = expandSyncWorkItems(
    [
      { marketplace: 'AMAZON_IN', ourIdentifier: 'B0OUR00001', competitorIdentifier: 'B0COMP0001' },
      { marketplace: 'AMAZON_IN', ourIdentifier: 'b0our00001', competitorIdentifier: 'B0COMP0002' },
    ],
    ['122001']
  );
  assert.equal(items.filter((item) => item.role === 'competitor').length, 2);
  assert.equal(items.filter((item) => item.role === 'ours').length, 1);
});

test('credit cap stops the run and mixed errors are partial', () => {
  assert.equal(shouldStopForCreditCap(50, 50), true);
  assert.equal(shouldStopForCreditCap(49, 50), false);
  assert.equal(syncRunStatus({ stoppedEarly: true, errorCount: 0, threw: false }), 'partial');
  assert.equal(syncRunStatus({ stoppedEarly: false, errorCount: 2, threw: false }), 'partial');
  assert.equal(syncRunStatus({ stoppedEarly: false, errorCount: 0, threw: false }), 'succeeded');
  assert.equal(syncRunStatus({ stoppedEarly: false, errorCount: 0, threw: true }), 'failed');
});

test('brand resolution prefers the mapping, then a known listing, then the title', () => {
  assert.equal(
    resolveCompetitorBrand({
      mappedBrand: 'Saved',
      scrapedBrand: 'Other',
      competitorIdentifier: 'B00RAEU6JY',
    }),
    'Saved'
  );
  assert.equal(
    resolveCompetitorBrand({
      scrapedBrand: 'SleepyHug',
      ourBrand: 'SleepyHug',
      competitorIdentifier: 'B00RAEU6JY',
    }),
    'Wakefit'
  );
  assert.equal(
    resolveCompetitorBrand({
      scrapedTitle: 'Springtek Ortho Mattress',
      competitorIdentifier: 'UNKNOWNID',
      skuId: 'SH-1',
    }),
    'Springtek'
  );
});

test('price alert status matches the grid rules', () => {
  assert.equal(classifyPriceAlert({ ourPrice: null, competitorPrices: [100] }), 'unavailable');
  assert.equal(classifyPriceAlert({ ourPrice: 100, competitorPrices: [90, 110] }), 'undercut');
  assert.equal(classifyPriceAlert({ ourPrice: 100, competitorPrices: [100, 120] }), 'matched');
  assert.equal(classifyPriceAlert({ ourPrice: 100, competitorPrices: [120] }), 'lowest');
  assert.equal(classifyPriceAlert({ ourPrice: 100, competitorPrices: [null] }), 'unavailable');
  assert.equal(priceDelta(90, 100), -10);
  assert.equal(criticalReviewPct(14, 3), 17);
  assert.equal(averagePrice([10, 11, 12]), 11);
});

test('a clock schedule runs only inside its window, and a manual run ignores the clock', () => {
  const base = {
    isEnabled: true,
    pincodes: ['122001'],
    timezone: 'Asia/Kolkata',
    lastStartedAt: null,
    now: '2026-10-13T03:45:00.000Z',
    nextRunAt: '2026-10-13T03:00:00.000Z',
    frequency: 'daily',
  };
  assert.deepEqual(
    decideScheduleRun({ ...base, respectSchedule: true, scheduledTimes: ['09:00'] }),
    { run: false, reason: 'notDue' }
  );
  assert.deepEqual(
    decideScheduleRun({
      ...base,
      respectSchedule: true,
      scheduledTimes: ['09:00'],
      now: '2026-10-13T03:30:00.000Z',
    }),
    { run: true }
  );
  assert.deepEqual(
    decideScheduleRun({ ...base, respectSchedule: false, scheduledTimes: ['09:00'] }),
    { run: true }
  );
  assert.deepEqual(
    decideScheduleRun({ ...base, respectSchedule: true, scheduledTimes: [], pincodes: [] }),
    { run: false, reason: 'noPincodes' }
  );
  assert.deepEqual(
    decideScheduleRun({
      ...base,
      respectSchedule: true,
      scheduledTimes: [],
      now: '2026-10-13T02:00:00.000Z',
    }),
    { run: false, reason: 'notDue' }
  );
});

test('work stops before the next item once credits used reach the cap', () => {
  const trimmed = trimWorkToCreditCap(
    [
      { id: 'a', credits: 5 },
      { id: 'b', credits: 5 },
      { id: 'c', credits: 5 },
    ],
    10
  );
  assert.deepEqual(trimmed.kept.map((item) => item.id), ['a', 'b']);
  assert.equal(trimmed.stoppedEarly, true);
  const full = trimWorkToCreditCap([{ id: 'a', credits: 5 }], 100);
  assert.equal(full.stoppedEarly, false);
});

test('daily series keeps the first price of each day and fills empty days', () => {
  const series = buildDailySeries({
    startDate: '2026-10-01',
    endDate: '2026-10-02',
    ourIdentifier: 'OURS',
    competitorIdentifier: 'COMP',
    snapshots: [
      { listingIdentifier: 'OURS', fetchedOn: '2026-10-01', sellingPrice: 100, mrp: null, rating: 4, reviewCount: 10 },
      { listingIdentifier: 'COMP', fetchedOn: '2026-10-01', sellingPrice: 80, mrp: 120, rating: 3, reviewCount: 5 },
    ],
  });
  assert.equal(series.length, 2);
  assert.equal(series[0].delta, -20);
  assert.equal(series[1].ourPrice, null);
  assert.equal(series[1].competitorPrice, null);
});
