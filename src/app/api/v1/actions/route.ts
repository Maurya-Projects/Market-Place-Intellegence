import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { evaluateRulesForWorkspace } from '@/lib/actions/rules-engine';
import { listMeta, parseListQuery } from '@/lib/http/list-query';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const searchParams = req.nextUrl.searchParams;
    const status = searchParams.get('status');

    // Run rules engine check to ensure all fresh alerts are calculated
    await evaluateRulesForWorkspace(auth.workspace.id).catch(() => {});

    const where: any = { workspaceId: auth.workspace.id };
    if (status && status !== 'ALL') {
      where.status = status;
    }

    const { limit, offset, page } = parseListQuery(searchParams);
    const requestId = crypto.randomUUID();
    const [alerts, total] = await Promise.all([
      prisma.alert.findMany({
        where,
        include: {
          product: {
            select: {
              title: true,
              identifier: true,
              marketplace: true,
              brand: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
      }),
      prisma.alert.count({ where }),
    ]);

    return NextResponse.json({
      data: alerts.map((a) => ({
        id: a.id,
        alertType: a.alertType,
        severity: a.severity,
        title: a.title,
        message: a.message,
        evidence: a.evidenceJson ? JSON.parse(a.evidenceJson) : null,
        recommendedAction: a.recommendedAction,
        status: a.status,
        product: a.product,
        createdAt: a.createdAt,
      })),
      meta: listMeta({ total, limit, offset, page, requestId }),
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

