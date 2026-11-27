import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const searchParams = req.nextUrl.searchParams;
    const sentiment = searchParams.get('sentiment');
    const productId = searchParams.get('productId');

    const where: any = { workspaceId: auth.workspace.id };
    if (sentiment && sentiment !== 'ALL') {
      where.sentimentTag = sentiment.toUpperCase();
    }
    if (productId && productId !== 'ALL') {
      where.productId = productId;
    }

    const reviews = await prisma.customerReview.findMany({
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
      orderBy: { reviewDate: 'desc' },
      take: 50,
    });

    // Rating breakdown summary
    const stats = await prisma.customerReview.groupBy({
      by: ['rating'],
      where: { workspaceId: auth.workspace.id },
      _count: true,
    });

    const sentimentStats = await prisma.customerReview.groupBy({
      by: ['sentimentTag'],
      where: { workspaceId: auth.workspace.id },
      _count: true,
    });

    return NextResponse.json({
      data: {
        reviews,
        ratingStats: stats,
        sentimentStats,
      },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

