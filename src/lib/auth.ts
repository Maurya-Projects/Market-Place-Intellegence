import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import { prisma } from './prisma';

function resolveJwtSecret(): Uint8Array {
  const fromEnv = process.env.JWT_SECRET?.trim();
  if (fromEnv) return new TextEncoder().encode(fromEnv);
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }
  // Local-only fallback so `next dev` works before .env is filled in.
  return new TextEncoder().encode('marketpulse-dev-only-jwt-secret');
}

const JWT_SECRET = resolveJwtSecret();

const TOKEN_COOKIE_NAME = 'marketpulse_session';

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: string;
  activeWorkspaceId: string;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_SECRET);
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(TOKEN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getAuthContext(req?: NextRequest) {
  let token: string | undefined;

  if (req) {
    const authHeader = req.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else {
      token = req.cookies.get(TOKEN_COOKIE_NAME)?.value;
    }
  } else {
    const cookieStore = await cookies();
    token = cookieStore.get(TOKEN_COOKIE_NAME)?.value;
  }

  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  // Verify user in database
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: {
      memberships: {
        include: {
          workspace: {
            include: {
              wallet: true,
            },
          },
        },
      },
    },
  });

  if (!user || user.status !== 'active') return null;

  // Determine active workspace
  let activeMembership = user.memberships.find(
    (m) => m.workspaceId === session.activeWorkspaceId
  );

  if (!activeMembership && user.memberships.length > 0) {
    activeMembership = user.memberships[0];
  }

  if (!activeMembership) return null;

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    workspace: activeMembership.workspace,
    membership: {
      role: activeMembership.role,
      joinedAt: activeMembership.joinedAt,
    },
    allWorkspaces: user.memberships.map((m) => ({
      id: m.workspace.id,
      name: m.workspace.name,
      slug: m.workspace.slug,
      role: m.role,
      availableCredits: m.workspace.wallet?.availableCredits ?? 0,
    })),
  };
}

export function roleAllows(
  userRole: string,
  minRole: 'viewer' | 'editor' | 'analyst' | 'admin' | 'owner' | 'platform_admin'
): boolean {
  if (userRole === 'platform_admin') return true;

  const hierarchy: Record<string, number> = {
    viewer: 1,
    analyst: 2,
    editor: 2,
    admin: 3,
    owner: 4,
    platform_admin: 5,
  };

  const userRank = hierarchy[userRole] || 0;
  const minRank = hierarchy[minRole] || 0;

  return userRank >= minRank;
}

export { TOKEN_COOKIE_NAME };

