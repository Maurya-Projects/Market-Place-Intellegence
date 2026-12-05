import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { listMeta, parseListQuery } from '@/lib/http/list-query';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const { limit, offset, page } = parseListQuery(req.nextUrl.searchParams);
    const where = { workspaceId: auth.workspace.id };
    const requestId = crypto.randomUUID();
    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        include: { order: true },
        orderBy: { issuedAt: 'desc' },
        skip: offset,
        take: limit,
      }),
      prisma.invoice.count({ where }),
    ]);

    return NextResponse.json({
      data: invoices.map((inv) => ({
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        billingName: inv.billingName,
        billingAddress: inv.billingAddress,
        gstin: inv.gstin,
        issuedAt: inv.issuedAt,
        order: {
          orderNumber: inv.order.orderNumber,
          creditsGranted: inv.order.creditsToGrant,
          totalMinor: inv.order.totalMinor,
          totalFormatted: `₹${(inv.order.totalMinor / 100).toLocaleString('en-IN')}`,
        },
        taxBreakdown: inv.taxBreakdownJson ? JSON.parse(inv.taxBreakdownJson) : null,
      })),
      meta: listMeta({ total, limit, offset, page, requestId }),
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

