import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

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

    // Format time series
    const ownHistory = product.snapshots.map((s) => ({
      date: new Date(s.capturedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
      timestamp: s.capturedAt,
      ourPrice: s.sellingPriceMinor / 100,
      pincode: s.pincode,
      availability: s.availabilityStatus,
      rating: s.rating,
    }));

    const competitorHistories = product.asOwnMappings.map((m) => ({
      competitorTitle: m.competitorProduct.title,
      competitorBrand: m.competitorBrand || m.competitorProduct.brand,
      history: m.competitorProduct.snapshots.map((cs) => ({
        date: new Date(cs.capturedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
        timestamp: cs.capturedAt,
        competitorPrice: cs.sellingPriceMinor / 100,
        availability: cs.availabilityStatus,
      })),
    }));

    return NextResponse.json({
      data: {
        product: {
          id: product.id,
          title: product.title,
          brand: product.brand,
          marketplace: product.marketplace,
          identifier: product.identifier,
        },
        history: ownHistory,
        competitors: competitorHistories,
      },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

