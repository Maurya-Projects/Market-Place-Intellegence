import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { buildPortfolioInsights } from '@/lib/insights/portfolio';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    }

    const mpParam = (req.nextUrl.searchParams.get('marketplace') || 'ALL').toUpperCase();
    const marketplaceFilter = mpParam === 'AMAZON_IN' || mpParam === 'FLIPKART' ? mpParam : 'ALL';

    const workspaceId = auth.workspace.id;

    const [products, mappings, pincodes, reviews, openAlertsCount] = await Promise.all([
      prisma.product.findMany({
        where: {
          workspaceId,
          status: 'active',
          ...(marketplaceFilter !== 'ALL' ? { marketplace: marketplaceFilter } : {}),
        },
        include: {
          snapshots: {
            where: { workspaceId },
            orderBy: { capturedAt: 'desc' },
            take: 15,
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.competitorMapping.findMany({
        where: {
          workspaceId,
          status: 'active',
        },
        select: {
          id: true,
          ourProductId: true,
          competitorProductId: true,
          competitorBrand: true,
        },
      }),
      prisma.pincode.findMany({
        where: {
          workspaceId,
          status: 'active',
        },
        select: {
          pincode: true,
          label: true,
          isDefault: true,
        },
        orderBy: { isDefault: 'desc' },
      }),
      prisma.customerReview.findMany({
        where: {
          workspaceId,
          ...(marketplaceFilter !== 'ALL' ? { marketplace: marketplaceFilter } : {}),
        },
        select: {
          sentimentTag: true,
          rating: true,
        },
      }),
      prisma.alert.count({
        where: {
          workspaceId,
          status: 'new',
        },
      }),
    ]);

    const insights = buildPortfolioInsights({
      products,
      mappings,
      pincodes,
      reviews,
      openAlertsCount,
    });

    return NextResponse.json({
      data: insights,
      meta: {
        requestId: crypto.randomUUID(),
        marketplace: marketplaceFilter,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}
