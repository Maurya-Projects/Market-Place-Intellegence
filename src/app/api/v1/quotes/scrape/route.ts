import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { calculateScrapeQuote } from '@/lib/quotes/quote-engine';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  quoteScrapeBodySchema,
} from '@/lib/validation';

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const { targets, includeReviews, selectedAttributes } = await parseJsonBody(req, quoteScrapeBodySchema);

    const quote = await calculateScrapeQuote({
      workspaceId: auth.workspace.id,
      userId: auth.user.id,
      targets,
      includeReviews,
      selectedAttributes,
    });

    return NextResponse.json({
      data: quote,
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}
