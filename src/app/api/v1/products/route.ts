import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { defaultScraperProvider } from '@/lib/scraper/adapter';
import { atomicDebitCredits, atomicRefundCredits, InsufficientCreditsError } from '@/lib/billing/wallet';
import { hasPermission } from '@/lib/permissions';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  productCreateBodySchema,
} from '@/lib/validation';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    }

    const searchParams = req.nextUrl.searchParams;
    const marketplace = searchParams.get('marketplace');
    const productType = searchParams.get('productType');
    const search = searchParams.get('search');
    const status = searchParams.get('status') || 'active';

    const where: any = {
      workspaceId: auth.workspace.id,
      status,
    };

    if (marketplace && marketplace !== 'ALL') {
      where.marketplace = marketplace;
    }

    if (productType && productType !== 'ALL') {
      where.productType = productType;
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { identifier: { contains: search } },
        { brand: { contains: search } },
        { sku: { contains: search } },
      ];
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        snapshots: {
          orderBy: { capturedAt: 'desc' },
          take: 1,
        },
        asOwnMappings: {
          include: {
            competitorProduct: {
              include: {
                snapshots: {
                  orderBy: { capturedAt: 'desc' },
                  take: 1,
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      data: products.map((p) => {
        const latestSnap = p.snapshots[0];
        return {
          id: p.id,
          marketplace: p.marketplace,
          identifier: p.identifier,
          title: p.title,
          brand: p.brand,
          sku: p.sku,
          productType: p.productType,
          targetPriceFloorMinor: p.targetPriceFloorMinor,
          targetPriceCeilMinor: p.targetPriceCeilMinor,
          status: p.status,
          latestSnapshot: latestSnap
            ? {
                sellingPriceMinor: latestSnap.sellingPriceMinor,
                mrpMinor: latestSnap.mrpMinor,
                discountPct: latestSnap.discountPct,
                rating: latestSnap.rating,
                reviewCount: latestSnap.reviewCount,
                availabilityStatus: latestSnap.availabilityStatus,
                buyboxStatus: latestSnap.buyboxStatus,
                pincode: latestSnap.pincode,
                capturedAt: latestSnap.capturedAt,
              }
            : null,
          competitorsCount: p.asOwnMappings.length,
          competitors: p.asOwnMappings.map((m) => ({
            id: m.competitorProduct.id,
            marketplace: m.competitorProduct.marketplace,
            identifier: m.competitorProduct.identifier,
            title: m.competitorProduct.title,
            brand: m.competitorProduct.brand,
            productType: m.competitorProduct.productType,
          })),
          createdAt: p.createdAt,
        };
      }),
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    }

    if (!hasPermission(auth.membership.role, 'edit_catalog')) {
      return NextResponse.json(
        { error: { message: 'Reviewers have read-only access. Only Admins and Editors can add products.' } },
        { status: 403 }
      );
    }

    const body = await parseJsonBody(req, productCreateBodySchema);
    let marketplace = body.marketplace.toUpperCase();
    let identifier = body.identifier.trim().toUpperCase();
    let title = body.title;
    let brand = body.brand;
    const {
      productUrl,
      sku,
      productType,
      targetPriceFloor,
      targetPriceCeil,
      autoFetch,
      includeReviews,
      selectedAttributes,
    } = body;

    // Validate identifier format
    const validation = defaultScraperProvider.validateTarget({
      marketplace,
      identifier,
      pincode: '560001',
    });

    if (!validation.valid) {
      return NextResponse.json({ error: { message: validation.error } }, { status: 422 });
    }

    // Check duplicate
    const existing = await prisma.product.findUnique({
      where: {
        workspaceId_marketplace_identifier: {
          workspaceId: auth.workspace.id,
          marketplace,
          identifier,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: { message: `Product with ${marketplace} ID ${identifier} already exists in this workspace.` } },
        { status: 409 }
      );
    }

    let initialSnapshotData: any = null;
    let creditsBilled = 0;

    // If autoFetch is enabled, debit credits atomically and fetch live intelligence (2x when reviews included)
    if (autoFetch) {
      const baseCost = marketplace === 'AMAZON_IN' ? 5 : 1;
      const creditCost = includeReviews ? baseCost * 2 : baseCost;
      try {
        await atomicDebitCredits({
          workspaceId: auth.workspace.id,
          credits: creditCost,
          reason: `Initial live scrape for ${marketplace} ${identifier}${includeReviews ? ' (including customer reviews)' : ''}`,
          actor: auth.user.id,
        });
        creditsBilled = creditCost;
      } catch (err: any) {
        if (err instanceof InsufficientCreditsError) {
          return NextResponse.json(
            {
              error: {
                code: 'INSUFFICIENT_CREDITS',
                message: `Insufficient wallet credits. Required: ${err.required} cr, Available: ${err.available} cr. Please recharge wallet or disable auto-fetch.`,
              },
            },
            { status: 402 }
          );
        }
        throw err;
      }

      try {
        const liveInfo = await defaultScraperProvider.fetchProduct(
          { marketplace, identifier, pincode: '560001' },
          { includeReviews: Boolean(includeReviews) }
        );
        if (liveInfo) {
          if (!title && liveInfo.title) title = liveInfo.title;
          if (!brand && liveInfo.brand) brand = liveInfo.brand;
          initialSnapshotData = liveInfo;
        }
      } catch (scrapeErr: any) {
        console.warn(`Initial scrape failed for ${identifier}, refunding credits:`, scrapeErr);
        // Refund credits on scrape failure
        if (creditsBilled > 0) {
          await atomicRefundCredits({
            workspaceId: auth.workspace.id,
            credits: creditsBilled,
            reason: `Refund: Initial scrape failed for ${marketplace} ${identifier}`,
            actor: auth.user.id,
          });
          creditsBilled = 0;
        }
        // If neither title nor brand was provided, we cannot proceed without minimal metadata
        if (!title && !brand) {
          return NextResponse.json(
            {
              error: {
                message: `Could not fetch details for ${identifier} from ${marketplace}. Please verify the ASIN/FSN or enter product name manually. (${scrapeErr.message})`,
              },
            },
            { status: 502 }
          );
        }
      }
    }

    const defaultUrl = marketplace === 'AMAZON_IN'
      ? `https://www.amazon.in/dp/${identifier}`
      : `https://www.flipkart.com/p/p/p?pid=${identifier}`;

    const product = await prisma.product.create({
      data: {
        workspaceId: auth.workspace.id,
        marketplace,
        identifier,
        productUrl: productUrl || defaultUrl,
        title: (title?.trim() || `${marketplace} Item ${identifier}`).slice(0, 512),
        brand: (brand?.trim() || 'Unknown').slice(0, 255),
        sku: sku?.trim() ? sku.trim().slice(0, 128) : null,
        productType,
        targetPriceFloorMinor: targetPriceFloor ? Math.round(targetPriceFloor * 100) : null,
        targetPriceCeilMinor: targetPriceCeil ? Math.round(targetPriceCeil * 100) : null,
        createdBy: auth.user.id,
      },
    });

    let savedSnapshot: any = null;
    let savedReviewsCount = 0;

    if (initialSnapshotData) {
      try {
        savedSnapshot = await prisma.priceSnapshot.create({
          data: {
            workspaceId: auth.workspace.id,
            productId: product.id,
            marketplace,
            identifier,
            pincode: '560001',
            sellingPriceMinor: initialSnapshotData.sellingPriceMinor || 0,
            mrpMinor: initialSnapshotData.mrpMinor || 0,
            discountPct: initialSnapshotData.discountPct || 0,
            rating: initialSnapshotData.rating || 0,
            reviewCount: initialSnapshotData.reviewCount || 0,
            availabilityStatus: (initialSnapshotData.availabilityStatus || 'IN_STOCK').slice(0, 32),
            sellerName: initialSnapshotData.sellerName ? initialSnapshotData.sellerName.slice(0, 255) : null,
            sellerRating: initialSnapshotData.sellerRating ? initialSnapshotData.sellerRating.slice(0, 128) : null,
            buyboxStatus: (initialSnapshotData.buyboxStatus || 'UNKNOWN').slice(0, 32),
            deliveryDetails: initialSnapshotData.deliveryDetails ? initialSnapshotData.deliveryDetails.slice(0, 512) : null,
            isPrime: typeof initialSnapshotData.isPrime === 'boolean' ? initialSnapshotData.isPrime : null,
            starDistributionJson: initialSnapshotData.starDistribution
              ? JSON.stringify(initialSnapshotData.starDistribution)
              : null,
            warrantyDetails: initialSnapshotData.warrantyDetails ? initialSnapshotData.warrantyDetails.slice(0, 512) : null,
            description: initialSnapshotData.description ?? null,
            providerId: (initialSnapshotData.providerId || 'scrapingbee').slice(0, 64),
            jobId: 'initial_create',
            capturedAt: new Date(),
          },
        });
      } catch (snapErr) {
        console.warn('Initial price snapshot creation skipped:', snapErr);
      }

      // Persist customer reviews if available
      if (Array.isArray(initialSnapshotData.reviews) && initialSnapshotData.reviews.length > 0) {
        for (const rev of initialSnapshotData.reviews) {
          try {
            await prisma.customerReview.upsert({
              where: {
                workspaceId_marketplace_reviewIdentifier: {
                  workspaceId: auth.workspace.id,
                  marketplace,
                  reviewIdentifier: String(rev.reviewIdentifier).slice(0, 128),
                },
              },
              update: {
                rating: rev.rating ?? 5,
                title: rev.title ? String(rev.title).slice(0, 512) : null,
                content: String(rev.content || ''),
                reviewerName: rev.author ? String(rev.author).slice(0, 255) : undefined,
                helpfulVotes: typeof rev.helpfulVotes === 'number' ? Math.round(rev.helpfulVotes) : undefined,
                reviewImagesJson: rev.images && rev.images.length > 0 ? JSON.stringify(rev.images) : undefined,
                verifiedPurchase: rev.verifiedPurchase ?? true,
                sentimentTag: rev.sentimentTag ? String(rev.sentimentTag).slice(0, 32) : 'NEUTRAL',
                reviewDate: rev.reviewDate ?? new Date(),
                scrapedAt: new Date(),
              },
              create: {
                workspaceId: auth.workspace.id,
                productId: product.id,
                marketplace,
                reviewIdentifier: String(rev.reviewIdentifier).slice(0, 128),
                rating: rev.rating ?? 5,
                title: rev.title ? String(rev.title).slice(0, 512) : null,
                content: String(rev.content || ''),
                reviewerName: rev.author ? String(rev.author).slice(0, 255) : null,
                helpfulVotes: typeof rev.helpfulVotes === 'number' ? Math.round(rev.helpfulVotes) : null,
                reviewImagesJson: rev.images && rev.images.length > 0 ? JSON.stringify(rev.images) : null,
                verifiedPurchase: rev.verifiedPurchase ?? true,
                sentimentTag: rev.sentimentTag ? String(rev.sentimentTag).slice(0, 32) : 'NEUTRAL',
                reviewDate: rev.reviewDate ?? new Date(),
                scrapedAt: new Date(),
              },
            });
            savedReviewsCount++;
          } catch (rErr) {
            console.warn('Failed to upsert customer review:', rErr);
          }
        }
      }
    }

    return NextResponse.json({
      data: {
        ...product,
        latestSnapshot: savedSnapshot,
        reviewsCount: savedReviewsCount,
        creditsBilled,
      },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

