import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { hasPermission } from '@/lib/permissions';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  competitorMappingBodySchema,
} from '@/lib/validation';
import { listMeta, parseListQuery } from '@/lib/http/list-query';

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);
  if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

  const searchParams = req.nextUrl.searchParams;
  const { limit, offset, page } = parseListQuery(searchParams);
  const ourProductId = searchParams.get('ourProductId');
  const where = {
    workspaceId: auth.workspace.id,
    ...(ourProductId ? { ourProductId } : {}),
  };
  const requestId = crypto.randomUUID();
  const [mappings, total] = await Promise.all([
    prisma.competitorMapping.findMany({
      where,
      include: {
        ourProduct: true,
        competitorProduct: true,
      },
      orderBy: { createdAt: 'desc' },
      skip: offset,
      take: limit,
    }),
    prisma.competitorMapping.count({ where }),
  ]);

  return NextResponse.json({
    data: mappings,
    meta: listMeta({ total, limit, offset, page, requestId }),
  });
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    if (!hasPermission(auth.membership.role, 'edit_catalog')) {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Editors or higher can map competitors.' } },
        { status: 403 }
      );
    }

    const { ourProductId, competitorProductId, competitorBrand } = await parseJsonBody(
      req,
      competitorMappingBodySchema
    );

    const duplicate = await prisma.competitorMapping.findFirst({
      where: {
        workspaceId: auth.workspace.id,
        competitorProductId,
        status: 'active',
        NOT: { ourProductId },
      },
    });
    if (duplicate) {
      return NextResponse.json(
        { error: { code: 'DUPLICATE_LISTING', message: 'That competitor listing is already mapped.' } },
        { status: 409 }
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
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}
