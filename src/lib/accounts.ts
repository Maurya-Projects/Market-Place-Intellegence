import { prisma } from './prisma';
import { GoogleAuthError, decideGoogleAccount, type GoogleIdentity } from './google-oauth';

function isUniqueConflict(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && (error as { code: string }).code === 'P2002';
}

async function firstWorkspace(userId: string) {
  const membership = await prisma.workspaceMember.findFirst({
    where: { userId },
    include: { workspace: true },
    orderBy: { joinedAt: 'asc' },
  });
  return membership?.workspace ?? null;
}

export async function createAccountWithWorkspace(input: {
  email: string;
  name: string;
  passwordHash: string | null;
  googleSub?: string | null;
  workspaceName?: string | null;
}) {
  const orgName = input.workspaceName?.trim() || `${input.name}'s Brands`;
  const slugBase = orgName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'workspace';
  const slug = `${slugBase}-${Math.random().toString(36).substring(2, 7)}`;

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: input.email,
        name: input.name.trim(),
        passwordHash: input.passwordHash,
        googleSub: input.googleSub ?? null,
        role: 'user',
        emailVerifiedAt: new Date(),
      },
    });

    const workspace = await tx.workspace.create({
      data: {
        name: orgName,
        slug,
        ownerUserId: user.id,
        defaultCurrency: 'INR',
        timezone: 'Asia/Kolkata',
        members: {
          create: {
            userId: user.id,
            role: 'owner',
          },
        },
        wallet: {
          create: {
            availableCredits: 50,
            reservedCredits: 0,
          },
        },
        pincodes: {
          create: {
            pincode: '560001',
            label: 'Bengaluru Central (Default)',
            isDefault: true,
          },
        },
      },
      include: {
        wallet: true,
      },
    });

    if (workspace.wallet) {
      await tx.creditLedger.create({
        data: {
          workspaceId: workspace.id,
          walletId: workspace.wallet.id,
          entryType: 'promotional_grant',
          amount: 50,
          balanceAfter: 50,
          referenceType: 'promotional_grant',
          referenceId: 'welcome-grant',
          idempotencyKey: `grant-welcome-${workspace.id}`,
          description: 'Free trial welcome credits',
          createdBy: 'system',
        },
      });
    }

    return { user, workspace };
  });
}

async function accountFor(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  const workspace = user ? await firstWorkspace(user.id) : null;
  if (!user || !workspace) throw new GoogleAuthError('google_failed');
  return { user, workspace };
}

async function relinkAfterRace(identity: GoogleIdentity) {
  const existing = (await prisma.user.findUnique({ where: { email: identity.email } }))
    ?? (await prisma.user.findUnique({ where: { googleSub: identity.sub } }));

  if (!existing || existing.status !== 'active') throw new GoogleAuthError('google_failed');
  if (existing.googleSub && existing.googleSub !== identity.sub) throw new GoogleAuthError('google_conflict');

  if (existing.googleSub !== identity.sub) {
    await prisma.user.update({
      where: { id: existing.id },
      data: { googleSub: identity.sub, emailVerifiedAt: new Date() },
    });
  }

  return accountFor(existing.id);
}

export type GoogleSignInResult =
  | { kind: 'needs_details' }
  | {
      kind: 'ready';
      user: { id: string; email: string; name: string; role: string };
      workspace: { id: string; name: string; slug: string };
    };

export async function completeGoogleSignIn(
  identity: GoogleIdentity,
  details?: { workspaceName: string },
): Promise<GoogleSignInResult> {
  const bySub = await prisma.user.findUnique({ where: { googleSub: identity.sub } });
  const byEmail = bySub ? null : await prisma.user.findUnique({ where: { email: identity.email } });
  const decision = decideGoogleAccount({
    bySub: bySub ? { id: bySub.id, status: bySub.status, email: bySub.email } : null,
    byEmail: byEmail ? { id: byEmail.id, status: byEmail.status, googleSub: byEmail.googleSub } : null,
    sub: identity.sub,
  });

  if (decision.action === 'inactive') throw new GoogleAuthError('google_inactive');
  if (decision.action === 'conflict') throw new GoogleAuthError('google_conflict');

  if (decision.action === 'create') {
    const workspaceName = details?.workspaceName?.trim();
    if (!workspaceName) return { kind: 'needs_details' };
    try {
      const created = await createAccountWithWorkspace({
        email: identity.email,
        name: identity.name,
        passwordHash: null,
        googleSub: identity.sub,
        workspaceName,
      });
      return { kind: 'ready', user: created.user, workspace: created.workspace };
    } catch (error) {
      if (!isUniqueConflict(error)) throw error;
      const linked = await relinkAfterRace(identity);
      return { kind: 'ready', user: linked.user, workspace: linked.workspace };
    }
  }

  if (decision.action === 'link') {
    await prisma.user.update({
      where: { id: decision.userId },
      data: { googleSub: identity.sub, emailVerifiedAt: new Date() },
    });
    const account = await accountFor(decision.userId);
    return { kind: 'ready', user: account.user, workspace: account.workspace };
  }

  if (bySub && bySub.email !== identity.email) {
    const taken = await prisma.user.findUnique({ where: { email: identity.email } });
    if (!taken) {
      await prisma.user.update({
        where: { id: bySub.id },
        data: { email: identity.email, emailVerifiedAt: new Date() },
      });
    }
  }

  const account = await accountFor(decision.userId);
  return { kind: 'ready', user: account.user, workspace: account.workspace };
}
