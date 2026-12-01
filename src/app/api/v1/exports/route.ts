import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { generateCsvString, formatPriceMatrixForExport, formatLedgerForExport } from '@/lib/exports/csv';
import { buildXlsxBuffer } from '@/lib/exports/xlsx';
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

    const { type, format } = await parseJsonBody(req, exportBodySchema);
    const ext = format === 'xlsx' ? 'xlsx' : 'csv';
    const filename = `marketpulse-${type}-${new Date().toISOString().split('T')[0]}.${ext}`;

    let exportRows: Array<Record<string, any>> = [];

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
          sellerName: snap?.sellerName,
          sellerRating: snap?.sellerRating,
          isPrime: snap?.isPrime,
          deliveryDetails: snap?.deliveryDetails,
          warrantyDetails: snap?.warrantyDetails,
          rating: snap?.rating,
          reviewCount: snap?.reviewCount,
          capturedAt: snap?.capturedAt,
        };
      });

      exportRows = formatPriceMatrixForExport(items);
    } else if (type === 'ledger') {
      const entries = await prisma.creditLedger.findMany({
        where: { workspaceId: auth.workspace.id },
        orderBy: { createdAt: 'desc' },
      });
      exportRows = formatLedgerForExport(entries);
    } else if (type === 'reviews') {
      const reviews = await prisma.customerReview.findMany({
        where: { workspaceId: auth.workspace.id },
        include: { product: true },
        orderBy: { reviewDate: 'desc' },
      });

      exportRows = reviews.map((r) => ({
        'Product Title': r.product.title,
        'Marketplace': r.marketplace,
        'Reviewer Name': r.reviewerName || '',
        'Rating': r.rating,
        'Helpful Votes': r.helpfulVotes ?? 0,
        'Review Title': r.title || '',
        'Review Content': r.content,
        'Verified Purchase': r.verifiedPurchase ? 'Yes' : 'No',
        'Sentiment': r.sentimentTag || 'NEUTRAL',
        'Date': r.reviewDate ? new Date(r.reviewDate).toISOString().split('T')[0] : '',
      }));
    } else if (type === 'products') {
      const products = await prisma.product.findMany({
        where: { workspaceId: auth.workspace.id },
        orderBy: { createdAt: 'desc' },
      });
      exportRows = products.map((p) => ({
        'Product Title': p.title,
        'Marketplace': p.marketplace,
        'Identifier (ASIN/FSN)': p.identifier,
        'SKU': p.sku || '',
        'Brand': p.brand || '',
        'Type': p.productType === 'own' ? 'Our Product' : 'Competitor',
        'Target Price Floor (₹)': p.targetPriceFloorMinor ? (p.targetPriceFloorMinor / 100).toFixed(2) : '',
        'Status': p.status,
        'Created At': p.createdAt.toISOString(),
      }));
    } else {
      return NextResponse.json({ error: { message: `Unsupported export type: ${type}` } }, { status: 400 });
    }

    if (format === 'xlsx') {
      const xlsxBuffer = await buildXlsxBuffer(type, exportRows);
      return new NextResponse(new Uint8Array(xlsxBuffer), {
        status: 200,
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': `attachment; filename="${filename}"`,
        },
      });
    }

    const csvContent = generateCsvString(exportRows);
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

