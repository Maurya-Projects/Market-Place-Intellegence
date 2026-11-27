import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { calculateScrapeQuote } from '@/lib/quotes/quote-engine';

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const body = await req.json();
    const { targets, includeReviews } = body;

    if (!Array.isArray(targets) || targets.length === 0) {
      return NextResponse.json(
        { error: { message: 'Must supply at least one target to calculate quote' } },
        { status: 400 }
      );
    }

    const quote = await calculateScrapeQuote({
      workspaceId: auth.workspace.id,
      userId: auth.user.id,
      targets,
      includeReviews: !!includeReviews,
    });

    return NextResponse.json({
      data: quote,
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

