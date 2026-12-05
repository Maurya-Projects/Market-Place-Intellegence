import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { classifyPriceAlert, resolveCompetitorBrand } from '@/lib/marketplace/pricing-rules';
import { listMeta, parseListQuery } from '@/lib/http/list-query';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const searchParams = req.nextUrl.searchParams;
    const pincode = searchParams.get('pincode');
    const marketplace = searchParams.get('marketplace');
    const search = searchParams.get('search');
    const { limit, offset, page } = parseListQuery(searchParams);
    const snapshotFilter = pincode && pincode !== 'ALL' ? { pincode } : undefined;
    const where: any = {
      workspaceId: auth.workspace.id,
      status: 'active',
      productType: 'own',
      ...(marketplace && marketplace !== 'ALL' ? { marketplace } : {}),
    };
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { identifier: { contains: search } },
        { brand: { contains: search } },
        { sku: { contains: search } },
      ];
    }

    const requestId = crypto.randomUUID();
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          snapshots: {
            where: snapshotFilter,
            orderBy: { capturedAt: 'desc' },
            take: 1,
          },
          asOwnMappings: {
            include: {
              competitorProduct: {
                include: {
                  snapshots: {
                    where: snapshotFilter,
                    orderBy: { capturedAt: 'desc' },
                    take: 1,
                  },
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    const matrix = products.map((ownProd) => {
      const ownSnap = ownProd.snapshots[0];
      const competitorComparisons = ownProd.asOwnMappings.map((mapping) => {
        const compProd = mapping.competitorProduct;
        const compSnap = compProd.snapshots[0];

        let priceDiffRupees: number | null = null;
        let priceDiffPct: number | null = null;

        if (ownSnap && compSnap) {
          const diffMinor = ownSnap.sellingPriceMinor - compSnap.sellingPriceMinor;
          priceDiffRupees = diffMinor / 100;
          priceDiffPct = Math.round((diffMinor / ownSnap.sellingPriceMinor) * 100);
        }

        return {
          mappingId: mapping.id,
          competitorId: compProd.id,
          competitorTitle: compProd.title,
          competitorBrand: resolveCompetitorBrand({
            mappedBrand: mapping.competitorBrand,
            scrapedBrand: compProd.brand,
            scrapedTitle: compProd.title,
            ourBrand: ownProd.brand,
            skuId: ownProd.sku,
            competitorIdentifier: compProd.identifier,
            ourIdentifier: ownProd.identifier,
          }),
          competitorMarketplace: compProd.marketplace,
          competitorIdentifier: compProd.identifier,
          competitorPriceMinor: compSnap?.sellingPriceMinor ?? null,
          competitorMrpMinor: compSnap?.mrpMinor ?? null,
          competitorDiscountPct: compSnap?.discountPct ?? null,
          competitorAvailability: compSnap?.availabilityStatus ?? 'UNKNOWN',
          competitorRating: compSnap?.rating ?? null,
          competitorReviewCount: compSnap?.reviewCount ?? 0,
          competitorLastFetched: compSnap?.capturedAt ?? null,
          priceDiffRupees, // positive = competitor is cheaper than us
          priceDiffPct,
        };
      });

      return {
        id: ownProd.id,
        title: ownProd.title,
        brand: ownProd.brand,
        sku: ownProd.sku,
        marketplace: ownProd.marketplace,
        identifier: ownProd.identifier,
        targetPriceFloorMinor: ownProd.targetPriceFloorMinor,
        targetPriceCeilMinor: ownProd.targetPriceCeilMinor,
        latestPriceMinor: ownSnap?.sellingPriceMinor ?? null,
        mrpMinor: ownSnap?.mrpMinor ?? null,
        discountPct: ownSnap?.discountPct ?? null,
        availabilityStatus: ownSnap?.availabilityStatus ?? 'UNKNOWN',
        buyboxStatus: ownSnap?.buyboxStatus ?? 'UNKNOWN',
        rating: ownSnap?.rating ?? null,
        reviewCount: ownSnap?.reviewCount ?? 0,
        pincode: ownSnap?.pincode ?? '560001',
        lastFetched: ownSnap?.capturedAt ?? null,
        isFresh: ownSnap ? Date.now() - new Date(ownSnap.capturedAt).getTime() < 24 * 3600 * 1000 : false,
        priceAlert: classifyPriceAlert({
          ourPrice: ownSnap ? ownSnap.sellingPriceMinor / 100 : null,
          competitorPrices: competitorComparisons.map((comp) =>
            comp.competitorPriceMinor === null ? null : comp.competitorPriceMinor / 100
          ),
        }),
        competitors: competitorComparisons,
      };
    });

    return NextResponse.json({
      data: matrix,
      meta: listMeta({ total, limit, offset, page, requestId }),
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

