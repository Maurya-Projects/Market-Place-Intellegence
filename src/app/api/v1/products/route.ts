import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { defaultScraperProvider } from '@/lib/scraper/adapter';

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

    const body = await req.json();
    let { marketplace, identifier, productUrl, title, brand, sku, productType = 'own', targetPriceFloor, targetPriceCeil } = body;

    if (!marketplace || !identifier) {
      return NextResponse.json(
        { error: { message: 'Marketplace and identifier (ASIN or FSN) are required' } },
        { status: 400 }
      );
    }

    marketplace = marketplace.toUpperCase();
    identifier = identifier.trim().toUpperCase();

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

    const product = await prisma.product.create({
      data: {
        workspaceId: auth.workspace.id,
        marketplace,
        identifier,
        productUrl,
        title: title?.trim() || `${marketplace} Item ${identifier}`,
        brand: brand?.trim() || 'Unknown',
        sku: sku?.trim(),
        productType,
        targetPriceFloorMinor: targetPriceFloor ? Math.round(targetPriceFloor * 100) : null,
        targetPriceCeilMinor: targetPriceCeil ? Math.round(targetPriceCeil * 100) : null,
        createdBy: auth.user.id,
      },
    });

    return NextResponse.json({
      data: product,
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

