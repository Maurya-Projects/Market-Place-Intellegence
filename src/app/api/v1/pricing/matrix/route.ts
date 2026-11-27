import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const searchParams = req.nextUrl.searchParams;
    const pincode = searchParams.get('pincode');
    const marketplace = searchParams.get('marketplace');

    const products = await prisma.product.findMany({
      where: {
        workspaceId: auth.workspace.id,
        status: 'active',
        productType: 'own',
        ...(marketplace && marketplace !== 'ALL' ? { marketplace } : {}),
      },
      include: {
        snapshots: {
          where: pincode && pincode !== 'ALL' ? { pincode } : undefined,
          orderBy: { capturedAt: 'desc' },
          take: 1,
        },
        asOwnMappings: {
          include: {
            competitorProduct: {
              include: {
                snapshots: {
                  where: pincode && pincode !== 'ALL' ? { pincode } : undefined,
                  orderBy: { capturedAt: 'desc' },
                  take: 1,
                },
              },
            },
          },
        },
      },
    });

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
          competitorBrand: mapping.competitorBrand || compProd.brand,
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
        competitors: competitorComparisons,
      };
    });

    return NextResponse.json({
      data: matrix,
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

