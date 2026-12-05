import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { extractReviewThemes } from '@/lib/reviews/themes';
import { listMeta, parseListQuery } from '@/lib/http/list-query';

function parseImagesJson(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const searchParams = req.nextUrl.searchParams;
    const sentiment = searchParams.get('sentiment');
    const productId = searchParams.get('productId');

    const baseWhere: any = { workspaceId: auth.workspace.id };
    if (productId && productId !== 'ALL') {
      baseWhere.productId = productId;
    }

    const where: any = { ...baseWhere };
    if (sentiment && sentiment !== 'ALL') {
      where.sentimentTag = sentiment.toUpperCase();
    }

    const { limit, offset, page } = parseListQuery(searchParams);
    const requestId = crypto.randomUUID();
    const [reviews, total, themeSourceReviews, stats, sentimentStats] = await Promise.all([
      prisma.customerReview.findMany({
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
        skip: offset,
        take: limit,
      }),
      prisma.customerReview.count({ where }),
      prisma.customerReview.findMany({
        where: baseWhere,
        select: {
          rating: true,
          title: true,
          content: true,
          sentimentTag: true,
        },
        orderBy: { reviewDate: 'desc' },
        take: 200,
      }),
      prisma.customerReview.groupBy({
        by: ['rating'],
        where: baseWhere,
        _count: true,
      }),
      prisma.customerReview.groupBy({
        by: ['sentimentTag'],
        where: baseWhere,
        _count: true,
      }),
    ]);

    const themes = extractReviewThemes(themeSourceReviews);

    return NextResponse.json({
      data: {
        reviews: reviews.map((r) => ({
          ...r,
          reviewImages: parseImagesJson(r.reviewImagesJson),
        })),
        ratingStats: stats,
        sentimentStats,
        themes,
      },
      meta: listMeta({ total, limit, offset, page, requestId }),
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

