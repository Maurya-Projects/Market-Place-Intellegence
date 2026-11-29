import { prisma } from '../prisma';

export interface WalletSummary {
  walletId: string;
  workspaceId: string;
  availableCredits: number;
  reservedCredits: number;
  totalActiveCredits: number;
  spentThisMonth: number;
}

export class InsufficientCreditsError extends Error {
  constructor(public required: number, public available: number) {
    super(`Insufficient credits: Required ${required}, but only ${available} available.`);
    this.name = 'InsufficientCreditsError';
  }
}

/**
 * Retrieves the current materialized wallet balance for a workspace
 */
export async function getWalletSummary(workspaceId: string): Promise<WalletSummary> {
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

  return {
    walletId: wallet.id,
    workspaceId: wallet.workspaceId,
    availableCredits: wallet.availableCredits,
    reservedCredits: wallet.reservedCredits,
    totalActiveCredits: wallet.availableCredits + wallet.reservedCredits,
    spentThisMonth,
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

    if (!wallet || wallet.availableCredits < creditsRequired) {
      throw new InsufficientCreditsError(creditsRequired, wallet?.availableCredits ?? 0);
    }

    const newAvailable = wallet.availableCredits - creditsRequired;
    const newReserved = wallet.reservedCredits + creditsRequired;

    // Update wallet
    await tx.wallet.update({
      where: { workspaceId },
      data: {
        availableCredits: newAvailable,
        reservedCredits: newReserved,
      },
    });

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

