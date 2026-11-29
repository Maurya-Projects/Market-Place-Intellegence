import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { checkAndExpireCredits, expireOldCreditsForAllWorkspaces } from '@/lib/billing/wallet';

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    }

    // If platform admin triggers sweep, process all workspaces; otherwise process active workspace
    if (auth.user.role === 'platform_admin') {
      const results = await expireOldCreditsForAllWorkspaces();
      const totalExpired = results.reduce((acc, r) => acc + r.expired, 0);

      return NextResponse.json({
        data: {
          processedWorkspaces: results.length,
          totalExpiredCredits: totalExpired,
          details: results,
        },
        meta: { requestId: crypto.randomUUID() },
      });
    }

    // Workspace owner / admin can trigger expiration check for their workspace
    const result = await checkAndExpireCredits(auth.workspace.id);

    return NextResponse.json({
      data: {
        workspaceId: auth.workspace.id,
        expiredCredits: result.expired,
        availableCredits: result.availableCredits,
      },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}
