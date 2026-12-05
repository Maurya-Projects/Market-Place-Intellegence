import { prisma } from './prisma';
import { activatePaidSubscription } from './billing/subscription';
import { workspaceCreateLimit, type WorkspaceCreateLimit } from './workspace-quota';

export type WorkspaceRole = 'owner' | 'admin' | 'editor' | 'viewer';

export type Permission =
  | 'manage_workspace'      // rename workspace, change settings
  | 'manage_team'           // invite members, change member roles, remove members
  | 'manage_billing'        // buy credit packs, subscribe, view invoices
  | 'edit_catalog'          // add products, edit details, map competitors, delete products
  | 'run_scrapes'           // trigger scraping jobs, create quotes
  | 'view_intelligence'     // view matrix, single-sku history, sentiment breakdown
  | 'export_data';          // export csv/reports

const ROLE_PERMISSIONS: Record<WorkspaceRole, Permission[]> = {
  owner: [
    'manage_workspace',
    'manage_team',
    'manage_billing',
    'edit_catalog',
    'run_scrapes',
    'view_intelligence',
    'export_data',
  ],
  admin: [
    'manage_workspace',
    'manage_team',
    'manage_billing',
    'edit_catalog',
    'run_scrapes',
    'view_intelligence',
    'export_data',
  ],
  editor: [
    'edit_catalog',
    'run_scrapes',
    'view_intelligence',
    'export_data',
  ],
  viewer: [
    'view_intelligence',
    'export_data',
  ],
};

/**
 * Normalizes DB role string to standard WorkspaceRole
 */
export function normalizeRole(dbRole: string): WorkspaceRole {
  const r = dbRole.toLowerCase();
  if (r === 'owner') return 'owner';
  if (r === 'admin' || r === 'platform_admin') return 'admin';
  if (r === 'editor' || r === 'analyst') return 'editor';
  return 'viewer';
}

/**
 * Checks if a normalized or raw role has a specific permission
 */
export function hasPermission(role: string, permission: Permission): boolean {
  if (role === 'platform_admin') return true;
  const normalized = normalizeRole(role);
  const permissions = ROLE_PERMISSIONS[normalized] || [];
  return permissions.includes(permission);
}

export interface WorkspacePlanInfo {
  planId?: string;
  planName: string;
  isMonthlyPlan: boolean;
  seatLimit: number;
  seatsUsed: number;
  canInviteMore: boolean;
}

/**
 * Calculates current seat limit and usage for a workspace based on active monthly plan
 */
export async function getWorkspacePlanInfo(workspaceId: string): Promise<WorkspacePlanInfo> {
  const [initialSub, memberCount] = await Promise.all([
    prisma.subscription.findFirst({
      where: {
        workspaceId,
        status: 'active',
      },
      include: {
        plan: true,
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.workspaceMember.count({
      where: { workspaceId },
    }),
  ]);

  let activeSub = initialSub;
  if (!activeSub) {
    const paidOrder = await prisma.order.findFirst({
      where: { workspaceId, status: 'paid', orderType: 'subscription' },
      orderBy: { createdAt: 'desc' },
    });
    if (paidOrder) {
      await activatePaidSubscription(paidOrder);
      activeSub = await prisma.subscription.findFirst({
        where: { workspaceId, status: 'active' },
        include: { plan: true },
        orderBy: { createdAt: 'desc' },
      });
    }
  }

  if (!activeSub || !activeSub.plan) {
    // Pay-As-You-Go / Free Tier: 1 Seat (Owner only)
    return {
      planName: 'Pay-As-You-Go (Credit Packs)',
      isMonthlyPlan: false,
      seatLimit: 1,
      seatsUsed: memberCount,
      canInviteMore: memberCount < 1,
    };
  }

  // Monthly subscription active
  const plan = activeSub.plan;
  let seatLimit = 3; // default for monthly

  if (plan.limitsJson) {
    try {
      const limits = JSON.parse(plan.limitsJson);
      if (typeof limits.teamSeats === 'number') {
        seatLimit = limits.teamSeats;
      }
    } catch {
      // fallback to name-based logic
    }
  }

  if (seatLimit === 3) {
    const pName = plan.name.toLowerCase();
    if (pName.includes('starter')) seatLimit = 1;
    else if (pName.includes('growth')) seatLimit = 3;
    else if (pName.includes('agency') || pName.includes('pro')) seatLimit = 10;
    else if (pName.includes('scale') || pName.includes('enterprise')) seatLimit = 25;
  }

  return {
    planId: plan.id,
    planName: `${plan.name} Monthly`,
    isMonthlyPlan: true,
    seatLimit,
    seatsUsed: memberCount,
    canInviteMore: memberCount < seatLimit,
  };
}

/**
 * Human-readable role metadata for UI displays
 */
export const ROLE_METADATA: Record<
  WorkspaceRole,
  { label: string; badgeVariant: 'purple' | 'blue' | 'slate'; description: string; permissions: string[] }
> = {
  owner: {
    label: 'Workspace Owner',
    badgeVariant: 'purple',
    description: 'Primary account holder. Full administrative, financial, and catalog permissions.',
    permissions: ['Manage Workspace & Billing', 'Invite & Remove Members', 'Add/Edit Catalog & Scrape'],
  },
  admin: {
    label: 'Admin',
    badgeVariant: 'purple',
    description: 'Full workspace management. Can invite team members, manage billing, add products, and run scrapes.',
    permissions: ['Invite & Manage Members', 'Manage Billing & Wallets', 'Add/Edit Catalog & Scrape'],
  },
  editor: {
    label: 'Editor',
    badgeVariant: 'blue',
    description: 'Operations specialist. Can add products, map competitors, trigger scrape jobs, and manage floor prices.',
    permissions: ['Add & Edit Catalog', 'Map Competitors', 'Trigger Scrapes & Export CSV'],
  },
  viewer: {
    label: 'Reviewer',
    badgeVariant: 'slate',
    description: 'Read-only analyst. Can inspect Price Matrices, customer review sentiment, defect radars, and export data.',
    permissions: ['View Price Matrix & Intelligence', 'Analyze Review Sentiment', 'Export Reports'],
  },
};

export type OwnedWorkspaceQuota = WorkspaceCreateLimit & {
  ownedCount: number;
  planName: string;
};

export async function getOwnedWorkspaceQuota(
  userId: string,
  userRole?: string
): Promise<OwnedWorkspaceQuota> {
  const [ownedCount, initialSub] = await Promise.all([
    prisma.workspace.count({ where: { ownerUserId: userId } }),
    prisma.subscription.findFirst({
      where: {
        status: 'active',
        workspace: { ownerUserId: userId },
      },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  let paidSub = initialSub;
  if (!paidSub) {
    const paidOrder = await prisma.order.findFirst({
      where: {
        status: 'paid',
        orderType: 'subscription',
        workspace: { ownerUserId: userId },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (paidOrder) {
      await activatePaidSubscription(paidOrder);
      paidSub = await prisma.subscription.findFirst({
        where: {
          status: 'active',
          workspace: { ownerUserId: userId },
        },
        include: { plan: true },
        orderBy: { createdAt: 'desc' },
      });
    }
  }

  const limit = workspaceCreateLimit({
    ownedCount,
    isMonthlyPlan: Boolean(paidSub?.plan),
    planName: paidSub?.plan?.name,
    limitsJson: paidSub?.plan?.limitsJson,
    isPlatformAdmin: userRole === 'platform_admin',
  });

  return {
    ...limit,
    ownedCount,
    planName: paidSub?.plan?.name || 'Free',
  };
}
