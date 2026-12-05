import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { extractReviewThemes } from '@/lib/reviews/themes';
import {
  averagePrice,
  buildDailySeries,
  criticalReviewPct,
  priceDelta,
  resolveCompetitorBrand,
} from '@/lib/marketplace/pricing-rules';

function starPct(raw: string | null | undefined, star: number): number | null {
  const parsed = safeParseJson<Record<string, number>>(raw);
  if (!parsed) return null;
  const value = parsed[String(star)];
  return typeof value === 'number' ? value : null;
}

function safeParseJson<T>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const { productId } = await params;
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        snapshots: {
          orderBy: { capturedAt: 'asc' },
          take: 50,
        },
        asOwnMappings: {
          include: {
            competitorProduct: {
              include: {
                snapshots: {
                  orderBy: { capturedAt: 'asc' },
                  take: 50,
                },
              },
            },
          },
        },
      },
    });

    if (!product || product.workspaceId !== auth.workspace.id) {
      return NextResponse.json({ error: { message: 'Product not found' } }, { status: 404 });
    }

    // Fetch customer reviews for sentiment and defect signal analysis
    const customerReviews = await prisma.customerReview.findMany({
      where: {
        workspaceId: auth.workspace.id,
        productId: product.id,
      },
      orderBy: { reviewDate: 'desc' },
      take: 50,
    });

    // Format own time series
    const ownHistory = product.snapshots.map((s) => ({
      date: new Date(s.capturedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
      timestamp: s.capturedAt,
      ourPrice: s.sellingPriceMinor / 100,
      mrp: s.mrpMinor / 100,
      discountPct: s.discountPct,
      pincode: s.pincode,
      availability: s.availabilityStatus,
      sellerName: s.sellerName,
      buyboxStatus: s.buyboxStatus,
      rating: s.rating,
      reviewCount: s.reviewCount,
    }));

    const dayKey = (value: Date) => value.toISOString().slice(0, 10);
    const latestOwn = product.snapshots[product.snapshots.length - 1];
    const ourPriceRupees = latestOwn ? latestOwn.sellingPriceMinor / 100 : null;
    const competitorPrices = product.asOwnMappings
      .map((m) => {
        const snaps = m.competitorProduct.snapshots || [];
        const latest = snaps[snaps.length - 1];
        return latest ? latest.sellingPriceMinor / 100 : null;
      })
      .filter((price): price is number => price !== null && price > 0);
    const avgCompetitorPrice = averagePrice(competitorPrices);

    const competitorHistories = product.asOwnMappings.map((m) => {
      const compSnaps = m.competitorProduct.snapshots || [];
      const latest = compSnaps[compSnaps.length - 1];
      const combined = [
        ...product.snapshots.map((s) => ({
          listingIdentifier: product.identifier,
          fetchedAt: s.capturedAt,
          sellingPrice: s.sellingPriceMinor / 100,
          mrp: s.mrpMinor / 100,
          rating: s.rating,
          reviewCount: s.reviewCount,
        })),
        ...compSnaps.map((s) => ({
          listingIdentifier: m.competitorProduct.identifier,
          fetchedAt: s.capturedAt,
          sellingPrice: s.sellingPriceMinor / 100,
          mrp: s.mrpMinor / 100,
          rating: s.rating,
          reviewCount: s.reviewCount,
        })),
      ].sort((left, right) => right.fetchedAt.getTime() - left.fetchedAt.getTime());
      const dates = combined.map((s) => dayKey(s.fetchedAt)).sort();
      const series =
        dates.length === 0
          ? []
          : buildDailySeries({
              startDate: dates[0],
              endDate: dates[dates.length - 1],
              ourIdentifier: product.identifier,
              competitorIdentifier: m.competitorProduct.identifier,
              snapshots: combined.map((s) => ({
                listingIdentifier: s.listingIdentifier,
                fetchedOn: dayKey(s.fetchedAt),
                sellingPrice: s.sellingPrice,
                mrp: s.mrp,
                rating: s.rating,
                reviewCount: s.reviewCount,
              })),
            });
      const compPrice = latest ? latest.sellingPriceMinor / 100 : null;
      return {
        id: m.competitorProduct.id,
        identifier: m.competitorProduct.identifier,
        marketplace: m.competitorProduct.marketplace,
        competitorTitle: m.competitorProduct.title,
        competitorBrand: resolveCompetitorBrand({
          mappedBrand: m.competitorBrand,
          scrapedBrand: m.competitorProduct.brand,
          scrapedTitle: m.competitorProduct.title,
          ourBrand: product.brand,
          skuId: product.sku,
          competitorIdentifier: m.competitorProduct.identifier,
          ourIdentifier: product.identifier,
        }),
        latestPrice: latest ? latest.sellingPriceMinor / 100 : 0,
        latestMrp: latest ? latest.mrpMinor / 100 : 0,
        latestDiscountPct: latest ? latest.discountPct : 0,
        latestRating: latest ? latest.rating : 0,
        latestReviewCount: latest ? latest.reviewCount : 0,
        latestAvailability: latest ? latest.availabilityStatus : 'IN_STOCK',
        latestSeller: latest ? latest.sellerName : null,
        priceDelta: priceDelta(compPrice, ourPriceRupees),
        series,
        history: compSnaps.map((cs) => ({
          date: new Date(cs.capturedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
          timestamp: cs.capturedAt,
          competitorPrice: cs.sellingPriceMinor / 100,
          mrp: cs.mrpMinor / 100,
          discountPct: cs.discountPct,
          availability: cs.availabilityStatus,
          rating: cs.rating,
          reviewCount: cs.reviewCount,
        })),
      };
    });

    // Prefer live scraped star distribution if present, else compute from ingested reviews (never fabricate)
    let starCounts: Record<number, number> | null = latestOwn
      ? safeParseJson<Record<number, number>>(latestOwn.starDistributionJson)
      : null;

    if (!starCounts && customerReviews.length > 0) {
      const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      customerReviews.forEach((r) => {
        const s = Math.min(5, Math.max(1, Math.round(r.rating)));
        counts[s] = (counts[s] || 0) + 1;
      });
      const total = customerReviews.length;
      starCounts = {
        1: Math.round((counts[1] / total) * 100),
        2: Math.round((counts[2] / total) * 100),
        3: Math.round((counts[3] / total) * 100),
        4: Math.round((counts[4] / total) * 100),
        5: Math.round((counts[5] / total) * 100),
      };
    }

    const themes = extractReviewThemes(customerReviews);

    return NextResponse.json({
      data: {
        product: {
          id: product.id,
          title: product.title,
          brand: product.brand,
          sku: product.sku,
          marketplace: product.marketplace,
          identifier: product.identifier,
          targetPriceFloor: product.targetPriceFloorMinor ? product.targetPriceFloorMinor / 100 : null,
          targetPriceCeil: product.targetPriceCeilMinor ? product.targetPriceCeilMinor / 100 : null,
          latestSnapshot: latestOwn
            ? {
                sellingPrice: latestOwn.sellingPriceMinor / 100,
                mrp: latestOwn.mrpMinor / 100,
                discountPct: latestOwn.discountPct,
                rating: latestOwn.rating,
                reviewCount: latestOwn.reviewCount,
                availability: latestOwn.availabilityStatus,
                sellerName: latestOwn.sellerName,
                sellerRating: latestOwn.sellerRating ?? null,
                buyboxStatus: latestOwn.buyboxStatus,
                isPrime: latestOwn.isPrime ?? null,
                deliveryDetails: latestOwn.deliveryDetails ?? null,
                warrantyDetails: latestOwn.warrantyDetails ?? null,
                description: latestOwn.description ?? null,
                capturedAt: latestOwn.capturedAt,
              }
            : null,
        },
        history: ownHistory,
        competitors: competitorHistories,
        avgCompetitorPrice,
        avgCompetitorDelta: priceDelta(avgCompetitorPrice, ourPriceRupees),
        ourCriticalPct: criticalReviewPct(
          latestOwn ? starPct(latestOwn.starDistributionJson, 1) : null,
          latestOwn ? starPct(latestOwn.starDistributionJson, 2) : null
        ),
        customerReviews: customerReviews.map((r) => ({
          id: r.id,
          rating: r.rating,
          title: r.title,
          content: r.content,
          reviewerName: r.reviewerName ?? null,
          helpfulVotes: r.helpfulVotes ?? 0,
          reviewImages: safeParseJson<string[]>(r.reviewImagesJson) ?? [],
          verifiedPurchase: r.verifiedPurchase,
          reviewDate: r.reviewDate,
          sentimentTag: r.sentimentTag,
        })),
        starDistribution: starCounts,
        themes,
      },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

