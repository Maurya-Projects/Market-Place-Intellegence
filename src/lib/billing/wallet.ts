import { prisma } from '../prisma';

export interface WalletSummary {
  walletId: string;
  workspaceId: string;
  availableCredits: number;
  reservedCredits: number;
  totalActiveCredits: number;
  spentThisMonth: number;
  expiringSoonCredits: number;
}

export class InsufficientCreditsError extends Error {
  public required: number;
  public available: number;
  constructor(required: number, available: number) {
    super(`Insufficient credits: Required ${required}, but only ${available} available.`);
    this.name = 'InsufficientCreditsError';
    this.required = required;
    this.available = available;
  }
}

/**
 * Automatically expires unused credits older than 30 days (1 month validity).
 * Uses FIFO accounting: debits consume the oldest positive grants first.
 * Any positive grants older than 30 days that were not consumed are expired atomically.
 */
export async function checkAndExpireCredits(workspaceId: string) {
  const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;
  const cutoffDate = new Date(Date.now() - ONE_MONTH_MS);

  return prisma.$transaction(async (tx) => {
    const wallet = await tx.wallet.findUnique({
      where: { workspaceId },
    });
    if (!wallet || wallet.availableCredits <= 0) {
      return { expired: 0, availableCredits: wallet?.availableCredits ?? 0 };
    }

    // 1. Only promotional and subscription credits expire after 30 days; purchased credit packs NEVER expire.
    const oldGrantsAgg = await tx.creditLedger.aggregate({
      where: {
        workspaceId,
        entryType: { in: ['promotional_grant', 'subscription_grant'] },
        amount: { gt: 0 },
        createdAt: { lt: cutoffDate },
      },
      _sum: { amount: true },
    });
    const totalOldGrants = oldGrantsAgg._sum.amount ?? 0;
    if (totalOldGrants <= 0) {
      return { expired: 0, availableCredits: wallet.availableCredits };
    }

    // 2. Sum of all debits / consumption ever across the workspace (excluding previous expirations)
    const debitsAgg = await tx.creditLedger.aggregate({
      where: {
        workspaceId,
        amount: { lt: 0 },
        entryType: { not: 'expiration' },
      },
      _sum: { amount: true },
    });
    const totalDebits = Math.abs(debitsAgg._sum.amount ?? 0);

    // 3. Sum of all credits previously expired
    const prevExpiredAgg = await tx.creditLedger.aggregate({
      where: {
        workspaceId,
        entryType: 'expiration',
      },
      _sum: { amount: true },
    });
    const previouslyExpired = Math.abs(prevExpiredAgg._sum.amount ?? 0);

    // Under FIFO, debits first consume the oldest grants (totalOldGrants).
    // Remaining unconsumed old credits = totalOldGrants - totalDebits - previouslyExpired.
    const unconsumedOldCredits = totalOldGrants - totalDebits - previouslyExpired;

    if (unconsumedOldCredits <= 0) {
      return { expired: 0, availableCredits: wallet.availableCredits };
    }

    // Expire at most what is currently available in the wallet
    const creditsToExpire = Math.min(wallet.availableCredits, unconsumedOldCredits);
    if (creditsToExpire <= 0) {
      return { expired: 0, availableCredits: wallet.availableCredits };
    }

    const newAvailable = wallet.availableCredits - creditsToExpire;

    await tx.wallet.update({
      where: { workspaceId },
      data: { availableCredits: newAvailable },
    });

    const dayKey = cutoffDate.toISOString().split('T')[0];
    const idempotencyKey = `expire-${workspaceId}-${dayKey}-${Date.now()}`;

    const ledger = await tx.creditLedger.create({
      data: {
        workspaceId,
        walletId: wallet.id,
        entryType: 'expiration',
        amount: -creditsToExpire,
        balanceAfter: newAvailable,
        referenceType: 'monthly_credit_expiration',
        referenceId: `cutoff_${dayKey}`,
        idempotencyKey,
        description: `Auto-expired ${creditsToExpire} unused credits older than 30 days (1 month validity)`,
        createdBy: 'system:expiration_cron',
      },
    });

    return {
      expired: creditsToExpire,
      availableCredits: newAvailable,
      ledgerId: ledger.id,
    };
  });
}

/**
 * System-wide sweep to expire credits older than 30 days across all workspaces
 */
export async function expireOldCreditsForAllWorkspaces() {
  const wallets = await prisma.wallet.findMany({
    where: { availableCredits: { gt: 0 } },
    select: { workspaceId: true },
  });

  const results = [];
  for (const w of wallets) {
    try {
      const res = await checkAndExpireCredits(w.workspaceId);
      if (res.expired > 0) {
        results.push({ workspaceId: w.workspaceId, expired: res.expired });
      }
    } catch (err) {
      console.error(`Failed to expire credits for workspace ${w.workspaceId}:`, err);
    }
  }

  return results;
}

/**
 * Retrieves the current materialized wallet balance for a workspace
 */
export async function getWalletSummary(workspaceId: string): Promise<WalletSummary> {
  // Prune any expired credits (> 30 days old) first
  await checkAndExpireCredits(workspaceId);

  let wallet = await prisma.wallet.findUnique({
    where: { workspaceId },
  });

  if (!wallet) {
    wallet = await prisma.wallet.create({
      data: {
        workspaceId,
        availableCredits: 0,
        reservedCredits: 0,
      },
    });
  }

  // Calculate credits spent in the current calendar month
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const settlementsThisMonth = await prisma.creditLedger.aggregate({
    where: {
      workspaceId,
      entryType: 'settlement',
      createdAt: { gte: startOfMonth },
    },
    _sum: {
      amount: true,
    },
  });

  const spentThisMonth = Math.abs(settlementsThisMonth._sum.amount ?? 0);

  // Credits expiring soon (granted 25-30 days ago that will expire in the next 5 days)
  const fiveDaysFromExpiry = new Date(Date.now() - 25 * 24 * 60 * 60 * 1000);
  const thirtyDaysCutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const expiringSoonGrants = await prisma.creditLedger.aggregate({
    where: {
      workspaceId,
      entryType: { in: ['promotional_grant', 'subscription_grant'] },
      amount: { gt: 0 },
      createdAt: { gte: thirtyDaysCutoff, lt: fiveDaysFromExpiry },
    },
    _sum: { amount: true },
  });
  const expiringSoonCredits = Math.min(wallet.availableCredits, expiringSoonGrants._sum.amount ?? 0);

  return {
    walletId: wallet.id,
    workspaceId: wallet.workspaceId,
    availableCredits: wallet.availableCredits,
    reservedCredits: wallet.reservedCredits,
    totalActiveCredits: wallet.availableCredits + wallet.reservedCredits,
    spentThisMonth,
    expiringSoonCredits,
  };
}

/**
 * Atomically reserves credits for a queued scrape job.
 * Prevents race conditions and wallet overspending.
 */
export async function atomicReserveCredits(params: {
  workspaceId: string;
  jobId: string;
  creditsRequired: number;
  idempotencyKey: string;
  createdBy: string;
  description?: string;
}) {
  const { workspaceId, jobId, creditsRequired, idempotencyKey, createdBy, description } = params;

  return prisma.$transaction(async (tx) => {
    // Check if reservation already exists for this idempotency key or job
    const existingLedger = await tx.creditLedger.findUnique({
      where: { idempotencyKey },
    });
    if (existingLedger) {
      return { success: true, alreadyProcessed: true, ledgerId: existingLedger.id };
    }

    const wallet = await tx.wallet.findUnique({
      where: { workspaceId },
    });

    if (!wallet) {
      throw new InsufficientCreditsError(creditsRequired, 0);
    }

    // Conditional update: check + debit in one statement so concurrent reserves cannot overspend.
    const reserved = await tx.wallet.updateMany({
      where: { workspaceId, availableCredits: { gte: creditsRequired } },
      data: {
        availableCredits: { decrement: creditsRequired },
        reservedCredits: { increment: creditsRequired },
      },
    });
    if (reserved.count === 0) {
      throw new InsufficientCreditsError(creditsRequired, wallet.availableCredits);
    }

    const fresh = await tx.wallet.findUnique({ where: { workspaceId } });
    if (!fresh) throw new InsufficientCreditsError(creditsRequired, 0);
    const newAvailable = fresh.availableCredits;
    const newReserved = fresh.reservedCredits;

    // Record immutable ledger entry (amount is negative for reservation debit from available)
    const ledger = await tx.creditLedger.create({
      data: {
        workspaceId,
        walletId: wallet.id,
        entryType: 'reservation',
        amount: -creditsRequired,
        balanceAfter: newAvailable,
        referenceType: 'job',
        referenceId: jobId,
        idempotencyKey,
        description: description || `Credits reserved for scrape job ${jobId}`,
        createdBy,
      },
    });

    // Create reservation record
    const expiresAt = new Date(Date.now() + 2 * 3600 * 1000); // 2 hour job TTL
    await tx.creditReservation.upsert({
      where: { jobId },
      update: {
        creditsReserved: creditsRequired,
        status: 'active',
        expiresAt,
      },
      create: {
        workspaceId,
        jobId,
        creditsReserved: creditsRequired,
        creditsSettled: 0,
        creditsReleased: 0,
        status: 'active',
        expiresAt,
      },
    });

    return {
      success: true,
      ledgerId: ledger.id,
      availableCredits: newAvailable,
      reservedCredits: newReserved,
    };
  });
}

/**
 * Settles billable credits for successful targets in a scrape job.
 * Releases any remaining reserved credits that were unused (e.g. failed or cancelled items).
 */
export async function atomicSettleAndRelease(params: {
  workspaceId: string;
  jobId: string;
  actualCreditsToSettle: number;
  totalReserved: number;
  reason?: string;
  actor?: string;
}) {
  const { workspaceId, jobId, actualCreditsToSettle, totalReserved, reason, actor = 'system' } = params;

  return prisma.$transaction(async (tx) => {
    const reservation = await tx.creditReservation.findUnique({
      where: { jobId },
    });

    if (!reservation) {
      throw new Error(`Reservation for job ${jobId} not found.`);
    }

    if (reservation.status === 'settled' || reservation.status === 'released') {
      return { success: true, alreadySettled: true };
    }

    const wallet = await tx.wallet.findUnique({
      where: { workspaceId },
    });
    if (!wallet) throw new Error(`Wallet not found for workspace ${workspaceId}`);

    const creditsToRelease = Math.max(0, totalReserved - actualCreditsToSettle);

    // Reserved credits decrease by the full reserved amount
    const newReserved = Math.max(0, wallet.reservedCredits - totalReserved);
    // Any unconsumed credits get released back to available balance!
    const newAvailable = wallet.availableCredits + creditsToRelease;

    await tx.wallet.update({
      where: { workspaceId },
      data: {
        availableCredits: newAvailable,
        reservedCredits: newReserved,
      },
    });

    // 1. Ledger entry for settlement (if billable work succeeded)
    if (actualCreditsToSettle > 0) {
      await tx.creditLedger.create({
        data: {
          workspaceId,
          walletId: wallet.id,
          entryType: 'settlement',
          amount: -actualCreditsToSettle, // settled deduction
          balanceAfter: newAvailable,
          referenceType: 'job',
          referenceId: jobId,
          idempotencyKey: `settle-${jobId}-${actualCreditsToSettle}`,
          description: `Settlement for job ${jobId}: ${actualCreditsToSettle} credits billed.`,
          createdBy: actor,
        },
      });
    }

    // 2. Ledger entry for released credits (failed or unperformed targets)
    if (creditsToRelease > 0) {
      await tx.creditLedger.create({
        data: {
          workspaceId,
          walletId: wallet.id,
          entryType: 'release',
          amount: creditsToRelease, // positive release back
          balanceAfter: newAvailable,
          referenceType: 'job',
          referenceId: jobId,
          idempotencyKey: `release-${jobId}-${creditsToRelease}`,
          description: reason || `Released ${creditsToRelease} unused reserved credits for job ${jobId}`,
          createdBy: actor,
        },
      });
    }

    // Update reservation record status
    await tx.creditReservation.update({
      where: { jobId },
      data: {
        creditsSettled: actualCreditsToSettle,
        creditsReleased: creditsToRelease,
        status: creditsToRelease > 0 && actualCreditsToSettle > 0 ? 'partial' : actualCreditsToSettle > 0 ? 'settled' : 'released',
      },
    });

    return {
      success: true,
      creditsSettled: actualCreditsToSettle,
      creditsReleased: creditsToRelease,
      availableCredits: newAvailable,
      reservedCredits: newReserved,
    };
  });
}

/**
 * Grants purchased credits to a workspace wallet upon verified payment.
 * Strictly idempotent: identical idempotencyKey or orderId will never grant credits twice.
 */
export async function grantCreditsFromPayment(params: {
  workspaceId: string;
  orderId: string;
  creditsToGrant: number;
  idempotencyKey: string;
  paymentId?: string;
  description?: string;
}) {
  const { workspaceId, orderId, creditsToGrant, idempotencyKey, paymentId, description } = params;

  return prisma.$transaction(async (tx) => {
    // Check if already processed
    const existing = await tx.creditLedger.findUnique({
      where: { idempotencyKey },
    });

    if (existing) {
      const currentWallet = await tx.wallet.findUnique({ where: { workspaceId } });
      return {
        success: true,
        alreadyProcessed: true,
        availableCredits: currentWallet?.availableCredits ?? 0,
      };
    }

    // Claim the order before crediting so checkout and webhook keys cannot both grant.
    const claimed = await tx.order.updateMany({
      where: { id: orderId, status: 'pending_payment' },
      data: { status: 'paid' },
    });
    if (claimed.count === 0) {
      const order = await tx.order.findUnique({ where: { id: orderId } });
      if (order?.status === 'paid') {
        const currentWallet = await tx.wallet.findUnique({ where: { workspaceId } });
        return {
          success: true,
          alreadyProcessed: true,
          availableCredits: currentWallet?.availableCredits ?? 0,
        };
      }
      throw new Error(
        order ? `Order ${orderId} cannot be paid from status ${order.status}.` : `Order ${orderId} not found.`
      );
    }

    let wallet = await tx.wallet.findUnique({
      where: { workspaceId },
    });

    if (!wallet) {
      wallet = await tx.wallet.create({
        data: {
          workspaceId,
          availableCredits: 0,
          reservedCredits: 0,
        },
      });
    }

    const newAvailable = wallet.availableCredits + creditsToGrant;

    await tx.wallet.update({
      where: { workspaceId },
      data: {
        availableCredits: newAvailable,
      },
    });

    const ledger = await tx.creditLedger.create({
      data: {
        workspaceId,
        walletId: wallet.id,
        entryType: 'purchase',
        amount: creditsToGrant,
        balanceAfter: newAvailable,
        referenceType: 'payment',
        referenceId: paymentId || orderId,
        idempotencyKey,
        description: description || `Purchased ${creditsToGrant} credits via Order ${orderId}`,
        createdBy: 'webhook:razorpay',
      },
    });

    return {
      success: true,
      ledgerId: ledger.id,
      availableCredits: newAvailable,
    };
  });
}

/**
 * Platform Admin Manual Credit Adjustment with mandatory audit log & reason
 */
export async function adminAdjustCredits(params: {
  workspaceId: string;
  amount: number; // can be positive or negative
  reason: string;
  adminUserId: string;
}) {
  const { workspaceId, amount, reason, adminUserId } = params;

  return prisma.$transaction(async (tx) => {
    const wallet = await tx.wallet.findUnique({
      where: { workspaceId },
    });
    if (!wallet) throw new Error('Wallet not found');

    const newAvailable = wallet.availableCredits + amount;
    if (newAvailable < 0) {
      throw new Error(`Adjustment would result in negative balance (${newAvailable}).`);
    }

    await tx.wallet.update({
      where: { workspaceId },
      data: { availableCredits: newAvailable },
    });

    const idempotencyKey = `admin-adj-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    const ledger = await tx.creditLedger.create({
      data: {
        workspaceId,
        walletId: wallet.id,
        entryType: 'admin_adjustment',
        amount,
        balanceAfter: newAvailable,
        referenceType: 'admin_case',
        referenceId: adminUserId,
        idempotencyKey,
        description: `Admin adjustment: ${reason}`,
        createdBy: `admin:${adminUserId}`,
      },
    });

    // Record audit log
    await tx.auditLog.create({
      data: {
        workspaceId,
        actorUserId: adminUserId,
        actorType: 'admin',
        action: 'CREDIT_ADJUSTMENT',
        resourceType: 'wallet',
        resourceId: wallet.id,
        beforeJson: JSON.stringify({ availableCredits: wallet.availableCredits }),
        afterJson: JSON.stringify({ availableCredits: newAvailable, adjustment: amount, reason }),
      },
    });

    return {
      success: true,
      ledgerId: ledger.id,
      availableCredits: newAvailable,
    };
  });
}

/**
 * Directly debits credits from a workspace wallet for immediate synchronous actions
 * (e.g. initial live product metadata/review fetch during product creation).
 */
export async function atomicDebitCredits(params: {
  workspaceId: string;
  credits: number;
  reason: string;
  actor: string;
  idempotencyKey?: string;
}) {
  const {
    workspaceId,
    credits,
    reason,
    actor,
    idempotencyKey = `debit_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
  } = params;
  if (credits <= 0) return { success: true, debited: 0 };

  return prisma.$transaction(async (tx) => {
    const wallet = await tx.wallet.findUnique({
      where: { workspaceId },
    });

    if (!wallet) {
      throw new InsufficientCreditsError(credits, 0);
    }

    const debited = await tx.wallet.updateMany({
      where: { workspaceId, availableCredits: { gte: credits } },
      data: { availableCredits: { decrement: credits } },
    });
    if (debited.count === 0) {
      throw new InsufficientCreditsError(credits, wallet.availableCredits);
    }

    const fresh = await tx.wallet.findUnique({ where: { workspaceId } });
    if (!fresh) throw new InsufficientCreditsError(credits, 0);
    const newAvailable = fresh.availableCredits;

    const ledger = await tx.creditLedger.create({
      data: {
        workspaceId,
        walletId: wallet.id,
        entryType: 'debit',
        amount: -credits,
        balanceAfter: newAvailable,
        referenceType: 'product_add_fetch',
        referenceId: idempotencyKey,
        idempotencyKey,
        description: reason,
        createdBy: actor,
      },
    });

    return {
      success: true,
      debited: credits,
      availableCredits: newAvailable,
      ledgerId: ledger.id,
    };
  });
}

/**
 * Atomically refunds credits back to the workspace wallet (e.g. If an initial live scrape fails)
 */
export async function atomicRefundCredits(params: {
  workspaceId: string;
  credits: number;
  reason: string;
  actor: string;
  referenceId?: string;
}) {
  const { workspaceId, credits, reason, actor, referenceId } = params;
  if (credits <= 0) return { success: true, refunded: 0 };

  return prisma.$transaction(async (tx) => {
    const wallet = await tx.wallet.findUnique({
      where: { workspaceId },
    });
    if (!wallet) return { success: false, refunded: 0 };

    const newAvailable = wallet.availableCredits + credits;
    await tx.wallet.update({
      where: { workspaceId },
      data: { availableCredits: newAvailable },
    });

    const idempotencyKey = `refund_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const ledger = await tx.creditLedger.create({
      data: {
        workspaceId,
        walletId: wallet.id,
        entryType: 'refund',
        amount: credits,
        balanceAfter: newAvailable,
        referenceType: 'scrape_failure_refund',
        referenceId: referenceId || idempotencyKey,
        idempotencyKey,
        description: reason,
        createdBy: actor,
      },
    });

    return {
      success: true,
      refunded: credits,
      availableCredits: newAvailable,
      ledgerId: ledger.id,
    };
  });
}


