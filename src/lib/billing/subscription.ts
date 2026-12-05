import { prisma } from '../prisma';

export type PaidOrderSlice = {
  workspaceId: string;
  orderType: string;
  creditsToGrant: number;
  subtotalMinor: number;
  billingDetailsJson: string | null;
};

export type PlanMatch = {
  id: string;
  includedCredits: number;
  priceMinor: number;
};

export function planIdFromPaidOrder(order: PaidOrderSlice, plans: PlanMatch[]): string | null {
  if (order.billingDetailsJson) {
    try {
      const parsed = JSON.parse(order.billingDetailsJson);
      if (typeof parsed?.planId === 'string' && parsed.planId) return parsed.planId;
    } catch {
      // fall through to price/credit match
    }
  }
  if (order.orderType !== 'subscription') return null;
  return (
    plans.find((p) => p.includedCredits === order.creditsToGrant && p.priceMinor === order.subtotalMinor)?.id ??
    null
  );
}

export async function activatePaidSubscription(order: PaidOrderSlice) {
  if (order.orderType !== 'subscription') return null;

  const plans = await prisma.plan.findMany({
    where: { active: true },
    select: { id: true, includedCredits: true, priceMinor: true },
  });
  const planId = planIdFromPaidOrder(order, plans);
  if (!planId) return null;

  const periodEnd = new Date();
  periodEnd.setMonth(periodEnd.getMonth() + 1);

  const existing = await prisma.subscription.findFirst({
    where: { workspaceId: order.workspaceId, status: 'active' },
    orderBy: { createdAt: 'desc' },
  });

  if (existing) {
    return prisma.subscription.update({
      where: { id: existing.id },
      data: { planId, currentPeriodEnd: periodEnd, cancelAtPeriodEnd: false },
    });
  }

  return prisma.subscription.create({
    data: {
      workspaceId: order.workspaceId,
      planId,
      status: 'active',
      currentPeriodStart: new Date(),
      currentPeriodEnd: periodEnd,
    },
  });
}
