import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { listMeta, parseListQuery } from '@/lib/http/list-query';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const searchParams = req.nextUrl.searchParams;
    const { limit, offset, page } = parseListQuery(searchParams);
    const type = searchParams.get('type');

    const where: any = { workspaceId: auth.workspace.id };
    if (type && type !== 'ALL') {
      where.entryType = type.toLowerCase();
    }

    const requestId = crypto.randomUUID();
    const [entries, total] = await Promise.all([
      prisma.creditLedger.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
      }),
      prisma.creditLedger.count({ where }),
    ]);

    return NextResponse.json({
      data: entries,
      meta: listMeta({ total, limit, offset, page, requestId }),
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

