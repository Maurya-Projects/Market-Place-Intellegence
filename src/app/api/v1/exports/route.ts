import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { generateCsvString, formatPriceMatrixForExport, formatLedgerForExport } from '@/lib/exports/csv';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  exportBodySchema,
} from '@/lib/validation';

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

    const { type } = await parseJsonBody(req, exportBodySchema);

    let csvContent = '';
    let filename = `marketpulse-${type}-${new Date().toISOString().split('T')[0]}.csv`;

    if (type === 'pricing_matrix') {
      const products = await prisma.product.findMany({
        where: { workspaceId: auth.workspace.id, status: 'active' },
        include: {
          snapshots: {
            orderBy: { capturedAt: 'desc' },
            take: 1,
          },
        },
      });

      const items = products.map((p) => {
        const snap = p.snapshots[0];
        return {
          productTitle: p.title,
          marketplace: p.marketplace,
          identifier: p.identifier,
          productType: p.productType,
          brand: p.brand,
          pincode: snap?.pincode || '560001',
          sellingPrice: snap?.sellingPriceMinor,
          mrp: snap?.mrpMinor,
          discountPct: snap?.discountPct,
          availabilityStatus: snap?.availabilityStatus,
          buyboxStatus: snap?.buyboxStatus,
          rating: snap?.rating,
          reviewCount: snap?.reviewCount,
          capturedAt: snap?.capturedAt,
        };
      });

      csvContent = generateCsvString(formatPriceMatrixForExport(items));
    } else if (type === 'ledger') {
      const entries = await prisma.creditLedger.findMany({
        where: { workspaceId: auth.workspace.id },
        orderBy: { createdAt: 'desc' },
      });
      csvContent = generateCsvString(formatLedgerForExport(entries));
    } else if (type === 'reviews') {
      const reviews = await prisma.customerReview.findMany({
        where: { workspaceId: auth.workspace.id },
        include: { product: true },
        orderBy: { reviewDate: 'desc' },
      });

      const formatted = reviews.map((r) => ({
        'Product Title': r.product.title,
        'Marketplace': r.marketplace,
        'Rating': r.rating,
        'Review Title': r.title || '',
        'Review Content': r.content,
        'Verified Purchase': r.verifiedPurchase ? 'Yes' : 'No',
        'Sentiment': r.sentimentTag || 'NEUTRAL',
        'Date': r.reviewDate ? new Date(r.reviewDate).toISOString().split('T')[0] : '',
      }));
      csvContent = generateCsvString(formatted);
    } else {
      return NextResponse.json({ error: { message: `Unsupported export type: ${type}` } }, { status: 400 });
    }

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

