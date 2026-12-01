import { prisma } from '../prisma';
import { calculateScrapeQuote } from '../quotes/quote-engine';
import { createAndQueueScrapeJob, type CreateJobInput } from '../scraper/job-runner';

export type ScheduleFrequency = '6h' | 'daily' | 'weekly';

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
  reason?: 'not_found' | 'no_targets' | 'cap_reached' | 'insufficient_credits';
  message?: string;
}

/**
 * Executes a single workspace schedule now: evaluates target list & quote, enforces
 * monthly credit cap + wallet balance (never goes negative), queues job, and updates status.
 */
export async function runScheduleNow(
  scheduleId: string,
  workspaceId: string,
  triggeredByUserId: string,
  deps?: {
    queueJob?: (input: CreateJobInput) => Promise<{ id: string }>;
  }
): Promise<RunScheduleResult> {
  const queueJob = deps?.queueJob ?? createAndQueueScrapeJob;

  const schedule = await prisma.scrapeSchedule.findUnique({
    where: { id: scheduleId },
  });

  if (!schedule || schedule.workspaceId !== workspaceId) {
    return { ran: false, scheduleId, reason: 'not_found', message: 'Schedule not found' };
  }

  let pincodes: string[] = [];
  try {
    pincodes = JSON.parse(schedule.pincodesJson);
  } catch {
    pincodes = ['560001'];
  }
  if (!Array.isArray(pincodes) || pincodes.length === 0) pincodes = ['560001'];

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

  if (schedule.creditsSpentThisMonth + quote.creditsRequired > schedule.monthlyCreditCap) {
    const msg = `Monthly credit cap (${schedule.monthlyCreditCap} cr) would be exceeded (spent ${schedule.creditsSpentThisMonth} + needs ${quote.creditsRequired}).`;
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

  if (quote.currentAvailableCredits < quote.creditsRequired) {
    const msg = `Insufficient credits to run "${schedule.name}": needs ${quote.creditsRequired} cr, available ${quote.currentAvailableCredits} cr.`;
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

  const now = new Date();
  await prisma.scrapeSchedule.update({
    where: { id: schedule.id },
    data: {
      status: 'active',
      lastRunAt: now,
      nextRunAt: computeNextRunAt(schedule.frequency, now),
      lastJobId: job.id,
      lastError: null,
      creditsSpentThisMonth: { increment: quote.creditsRequired },
    },
  });

  return {
    ran: true,
    scheduleId: schedule.id,
    jobId: job.id,
    creditsEstimated: quote.creditsRequired,
  };
}

/**
 * Finds and executes all active due schedules (either for a single workspace or all workspaces).
 */
export async function runDueSchedules(workspaceId?: string, triggeredByUserId?: string) {
  const now = new Date();
  const due = await prisma.scrapeSchedule.findMany({
    where: {
      ...(workspaceId ? { workspaceId } : {}),
      status: 'active',
      nextRunAt: { lte: now },
    },
    orderBy: { nextRunAt: 'asc' },
    take: 50,
  });

  const results: RunScheduleResult[] = [];
  for (const sched of due) {
    const res = await runScheduleNow(
      sched.id,
      sched.workspaceId,
      triggeredByUserId || sched.createdBy
    );
    results.push(res);
  }
  return results;
}
