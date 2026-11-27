import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthContext(req);
  if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

  const { id } = await params;
  const quote = await prisma.quote.findUnique({
    where: { id },
  });

  if (!quote || quote.workspaceId !== auth.workspace.id) {
    return NextResponse.json({ error: { message: 'Quote not found' } }, { status: 404 });
  }

  return NextResponse.json({
    data: {
      ...quote,
      lineItems: JSON.parse(quote.lineItemsJson),
      isExpired: new Date() > quote.expiresAt,
    },
    meta: { requestId: crypto.randomUUID() },
  });
}

