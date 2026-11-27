import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);
  if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

  const mappings = await prisma.competitorMapping.findMany({
    where: { workspaceId: auth.workspace.id },
    include: {
      ourProduct: true,
      competitorProduct: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ data: mappings, meta: { requestId: crypto.randomUUID() } });
}

export async function POST(req: NextRequest) {
  const auth = await getAuthContext(req);
  if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

  const { ourProductId, competitorProductId, competitorBrand } = await req.json();

  if (!ourProductId || !competitorProductId) {
    return NextResponse.json(
      { error: { message: 'ourProductId and competitorProductId are required' } },
      { status: 400 }
    );
  }

  const mapping = await prisma.competitorMapping.upsert({
    where: {
      workspaceId_ourProductId_competitorProductId: {
        workspaceId: auth.workspace.id,
        ourProductId,
        competitorProductId,
      },
    },
    update: {
      competitorBrand,
      status: 'active',
    },
    create: {
      workspaceId: auth.workspace.id,
      ourProductId,
      competitorProductId,
      competitorBrand,
    },
  });

  return NextResponse.json({ data: mapping, meta: { requestId: crypto.randomUUID() } });
}

