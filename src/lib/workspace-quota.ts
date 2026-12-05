export type WorkspaceCreateLimitInput = {
  ownedCount: number;
  isMonthlyPlan: boolean;
  planName?: string | null;
  limitsJson?: string | null;
  isPlatformAdmin?: boolean;
};

export type WorkspaceCreateLimit = {
  limit: number;
  canCreate: boolean;
  isFree: boolean;
};

function parseWorkspaceCap(planName?: string | null, limitsJson?: string | null): number {
  if (limitsJson) {
    try {
      const limits = JSON.parse(limitsJson);
      if (typeof limits.workspaces === 'number' && limits.workspaces > 0) {
        return limits.workspaces;
      }
    } catch {
      // fall through to name-based cap
    }
  }

  const pName = (planName || '').toLowerCase();
  if (pName.includes('starter')) return 1;
  if (pName.includes('agency') || pName.includes('pro')) return 10;
  if (pName.includes('scale') || pName.includes('enterprise')) return 25;
  return 3;
}

export function workspaceCreateLimit(input: WorkspaceCreateLimitInput): WorkspaceCreateLimit {
  if (input.isPlatformAdmin) {
    return { limit: Number.POSITIVE_INFINITY, canCreate: true, isFree: false };
  }

  if (!input.isMonthlyPlan) {
    return { limit: 1, canCreate: input.ownedCount < 1, isFree: true };
  }

  const limit = parseWorkspaceCap(input.planName, input.limitsJson);
  return {
    limit,
    canCreate: input.ownedCount < limit,
    isFree: false,
  };
}

export function workspaceRoleLabel(role: string): string {
  const r = role.toLowerCase();
  if (r === 'owner') return 'Owner';
  if (r === 'admin' || r === 'platform_admin') return 'Admin';
  if (r === 'editor' || r === 'analyst') return 'Editor';
  return 'Reviewer';
}
