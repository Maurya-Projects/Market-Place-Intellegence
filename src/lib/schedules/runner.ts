import { prisma } from '../prisma';
import { calculateScrapeQuote } from '../quotes/quote-engine';
import { createAndQueueScrapeJob, type CreateJobInput } from '../scraper/job-runner';
import { atomicSettleAndRelease } from '../billing/wallet';
import { decideScheduleRun, STALE_SYNC_RUN_MS, trimWorkToCreditCap } from '../marketplace/pricing-rules';

export type ScheduleFrequency = '6h' | 'daily' | 'weekly';

/** Due-schedule sweeps stay off. A person running one schedule still fetches. Set true to turn the timer back on. */
export const SCHEDULE_AUTO_RUN = false;

/**
 * Advances a schedule's nextRunAt timestamp cleanly in UTC by frequency.
 */
export function computeNextRunAt(frequency: string, from: Date = new Date()): Date {
  const baseMs = from.getTime();
  if (frequency === '6h') return new Date(baseMs + 6 * 60 * 60 * 1000);
  if (frequency === 'weekly') return new Date(baseMs + 7 * 24 * 60 * 60 * 1000);
  return new Date(baseMs + 24 * 60 * 60 * 1000);
}

export interface RunScheduleResult {
  ran: boolean;
  scheduleId: string;
  jobId?: string;
  creditsEstimated?: number;
  stoppedEarly?: boolean;
  reason?: 'not_found' | 'no_targets' | 'cap_reached' | 'insufficient_credits' | 'notDue' | 'noPincodes' | 'disabled';
  message?: string;
}

/**
 * Executes a single workspace schedule now: evaluates target list & quote, enforces
 * monthly credit cap + wallet balance (never goes negative), queues job, and updates status.
 */
const SKIP_MESSAGE: Record<'notDue' | 'noPincodes' | 'disabled', string> = {
  notDue: 'The next scheduled sync is not due yet',
  noPincodes: 'Add at least one pincode in settings',
  disabled: 'Scraping is turned off in settings',
};

export async function runScheduleNow(
  scheduleId: string,
  workspaceId: string,
  triggeredByUserId: string,
  deps?: {
    queueJob?: (input: CreateJobInput) => Promise<{ id: string }>;
    respectSchedule?: boolean;
    now?: Date;
  }
): Promise<RunScheduleResult> {
  const queueJob = deps?.queueJob ?? createAndQueueScrapeJob;
  const now = deps?.now ?? new Date();
  const respectSchedule = deps?.respectSchedule === true;

  const schedule = await prisma.scrapeSchedule.findUnique({
    where: { id: scheduleId },
  });

  if (!schedule || schedule.workspaceId !== workspaceId) {
    return { ran: false, scheduleId, reason: 'not_found', message: 'Schedule not found' };
  }

  let pincodes: string[] = [];
  try {
    const parsed = JSON.parse(schedule.pincodesJson);
    if (Array.isArray(parsed)) pincodes = parsed.filter((pin) => typeof pin === 'string' && pin.length > 0);
  } catch {
    pincodes = [];
  }

  let scheduledTimes: string[] = [];
  try {
    const parsedTimes = JSON.parse(schedule.scheduledTimesJson || '[]');
    if (Array.isArray(parsedTimes)) {
      scheduledTimes = parsedTimes.filter((time) => typeof time === 'string');
    }
  } catch {
    scheduledTimes = [];
  }

  const decision = decideScheduleRun({
    respectSchedule,
    isEnabled: schedule.status === 'active',
    pincodes,
    scheduledTimes,
    timezone: schedule.timezone || 'Asia/Kolkata',
    lastStartedAt: schedule.lastRunAt ? schedule.lastRunAt.toISOString() : null,
    now: now.toISOString(),
    nextRunAt: schedule.nextRunAt.toISOString(),
    frequency: schedule.frequency,
  });
  if (!decision.run) {
    return {
      ran: false,
      scheduleId,
      reason: decision.reason,
      message: SKIP_MESSAGE[decision.reason],
    };
  }

  let productIdsFilter: string[] | null = null;
  if (schedule.productIdsJson) {
    try {
      const parsed = JSON.parse(schedule.productIdsJson);
      if (Array.isArray(parsed) && parsed.length > 0) productIdsFilter = parsed;
    } catch {
      productIdsFilter = null;
    }
  }

  let selectedAttributes: Record<string, boolean> | undefined;
  if (schedule.selectedAttributesJson) {
    try {
      selectedAttributes = JSON.parse(schedule.selectedAttributesJson);
    } catch {
      selectedAttributes = undefined;
    }
  }

  // Fetch matching active workspace products
  const ownProducts = await prisma.product.findMany({
    where: {
      workspaceId,
      status: 'active',
      productType: 'own',
      ...(schedule.marketplace !== 'ALL' ? { marketplace: schedule.marketplace } : {}),
      ...(productIdsFilter ? { id: { in: productIdsFilter } } : {}),
    },
    include: {
      asOwnMappings: {
        where: { status: 'active' },
        include: { competitorProduct: true },
      },
    },
  });

  const targetMap = new Map<
    string,
    { productId: string; marketplace: string; identifier: string; pincodes: string[] }
  >();

  for (const own of ownProducts) {
    targetMap.set(own.id, {
      productId: own.id,
      marketplace: own.marketplace,
      identifier: own.identifier,
      pincodes,
    });

    if (schedule.targetMode === 'competitors') {
      for (const m of own.asOwnMappings) {
        const comp = m.competitorProduct;
        if (!comp || comp.status !== 'active') continue;
        if (schedule.marketplace !== 'ALL' && comp.marketplace !== schedule.marketplace) continue;
        targetMap.set(comp.id, {
          productId: comp.id,
          marketplace: comp.marketplace,
          identifier: comp.identifier,
          pincodes,
        });
      }
    }
  }

  const targets = Array.from(targetMap.values());
  if (targets.length === 0) {
    return {
      ran: false,
      scheduleId,
      reason: 'no_targets',
      message: 'No active matching products found for schedule',
    };
  }

  const quote = await calculateScrapeQuote({
    workspaceId,
    userId: triggeredByUserId,
    targets,
    includeReviews: schedule.includeReviews,
    selectedAttributes,
  });

  const maxCreditsPerRun = schedule.maxCreditsPerRun ?? 100000;
  const trimmed = trimWorkToCreditCap(
    quote.lineItems.map((item) => ({ item, credits: item.creditsPerTarget })),
    maxCreditsPerRun
  );
  let creditsRequired = quote.creditsRequired;
  if (trimmed.stoppedEarly) {
    if (trimmed.kept.length === 0 || !quote.quoteId) {
      return {
        ran: false,
        scheduleId,
        reason: 'cap_reached',
        message: 'Per-run credit cap is below the cost of one target.',
      };
    }
    const kept = trimmed.kept.map((row) => row.item);
    creditsRequired = kept.reduce((sum, item) => sum + item.creditsPerTarget, 0);
    await prisma.quote.update({
      where: { id: quote.quoteId },
      data: {
        lineItemsJson: JSON.stringify(kept),
        creditsRequired,
        selectedAttributesJson: JSON.stringify({
          ...(selectedAttributes ?? {}),
          __stoppedEarly: true,
        }),
      },
    });
  }

  if (schedule.creditsSpentThisMonth + creditsRequired > schedule.monthlyCreditCap) {
    const msg = `Monthly credit cap (${schedule.monthlyCreditCap} cr) would be exceeded (spent ${schedule.creditsSpentThisMonth} + needs ${creditsRequired}).`;
    await prisma.$transaction([
      prisma.scrapeSchedule.update({
        where: { id: schedule.id },
        data: { status: 'paused_cap_reached', lastError: msg.slice(0, 512) },
      }),
      prisma.alert.create({
        data: {
          workspaceId,
          alertType: 'schedule_paused',
          severity: 'medium',
          title: `Schedule "${schedule.name}" paused: monthly cap reached`,
          message: msg,
          recommendedAction: 'Increase monthly credit cap or adjust schedule frequency.',
          status: 'new',
        },
      }),
    ]);
    return { ran: false, scheduleId: schedule.id, reason: 'cap_reached', message: msg };
  }

  if (quote.currentAvailableCredits < creditsRequired) {
    const msg = `Insufficient credits to run "${schedule.name}": needs ${creditsRequired} cr, available ${quote.currentAvailableCredits} cr.`;
    await prisma.$transaction([
      prisma.scrapeSchedule.update({
        where: { id: schedule.id },
        data: { status: 'paused_insufficient_credits', lastError: msg.slice(0, 512) },
      }),
      prisma.alert.create({
        data: {
          workspaceId,
          alertType: 'schedule_paused',
          severity: 'high',
          title: `Schedule "${schedule.name}" paused: low credits`,
          message: msg,
          recommendedAction: 'Top up wallet credits, then resume the schedule.',
          status: 'new',
        },
      }),
    ]);
    return { ran: false, scheduleId: schedule.id, reason: 'insufficient_credits', message: msg };
  }

  const job = await queueJob({
    workspaceId,
    userId: triggeredByUserId,
    quoteId: quote.quoteId!,
  });

  await prisma.scrapeSchedule.update({
    where: { id: schedule.id },
    data: {
      status: 'active',
      lastRunAt: now,
      nextRunAt: computeNextRunAt(schedule.frequency, now),
      lastJobId: job.id,
      lastError: null,
      creditsSpentThisMonth: { increment: creditsRequired },
    },
  });

  return {
    ran: true,
    scheduleId: schedule.id,
    jobId: job.id,
    creditsEstimated: creditsRequired,
    stoppedEarly: trimmed.stoppedEarly,
  };
}

/**
 * Finds and executes all active due schedules (either for a single workspace or all workspaces).
 */
export async function failStaleRunningJobs(now = new Date(), workspaceId?: string) {
  const cutoff = new Date(now.getTime() - STALE_SYNC_RUN_MS);
  const stale = await prisma.scrapeJob.findMany({
    where: {
      ...(workspaceId ? { workspaceId } : {}),
      status: 'running',
      startedAt: { lt: cutoff },
    },
    include: { items: true },
    take: 20,
  });

  for (const job of stale) {
    const settled = job.items
      .filter((item) => item.status === 'succeeded')
      .reduce((sum, item) => sum + item.creditsSettled, 0);
    try {
      await atomicSettleAndRelease({
        workspaceId: job.workspaceId,
        jobId: job.id,
        actualCreditsToSettle: settled,
        totalReserved: job.creditsEstimated,
        reason: 'Run did not finish',
        actor: 'scraper:stale',
      });
    } catch {
      // A stuck row with no open reservation is still closed below.
    }
    await prisma.scrapeJobItem.updateMany({
      where: { jobId: job.id, status: { in: ['queued', 'running'] } },
      data: {
        status: 'failed',
        errorCode: 'STALE_RUN',
        errorMessageSafe: 'Run did not finish',
        creditsSettled: 0,
        completedAt: now,
      },
    });
    await prisma.scrapeJob.update({
      where: { id: job.id },
      data: {
        status: 'failed',
        completedAt: now,
        creditsSettled: settled,
        creditsReleased: Math.max(0, job.creditsEstimated - settled),
      },
    });
  }
  return stale.length;
}

export async function runDueSchedules(workspaceId?: string, triggeredByUserId?: string) {
  if (!SCHEDULE_AUTO_RUN) return [];
  const now = new Date();
  await failStaleRunningJobs(now, workspaceId);
  const active = await prisma.scrapeSchedule.findMany({
    where: {
      ...(workspaceId ? { workspaceId } : {}),
      status: 'active',
    },
    orderBy: { nextRunAt: 'asc' },
    take: 50,
  });

  const results: RunScheduleResult[] = [];
  for (const sched of active) {
    const res = await runScheduleNow(sched.id, sched.workspaceId, triggeredByUserId || sched.createdBy, {
      respectSchedule: true,
      now,
    });
    if (!res.ran && res.reason === 'notDue') continue;
    results.push(res);
  }
  return results;
}
