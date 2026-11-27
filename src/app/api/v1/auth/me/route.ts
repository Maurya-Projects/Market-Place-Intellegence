import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } },
        { status: 401 }
      );
    }

    return NextResponse.json({
      data: {
        user: auth.user,
        workspace: {
          id: auth.workspace.id,
          name: auth.workspace.name,
          slug: auth.workspace.slug,
          role: auth.membership.role,
          defaultCurrency: auth.workspace.defaultCurrency,
          availableCredits: auth.workspace.wallet?.availableCredits ?? 0,
          reservedCredits: auth.workspace.wallet?.reservedCredits ?? 0,
        },
        allWorkspaces: auth.allWorkspaces,
      },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: { code: 'SERVER_ERROR', message: error.message } },
      { status: 500 }
    );
  }
}

