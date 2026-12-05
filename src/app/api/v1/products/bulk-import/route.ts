import { NextRequest, NextResponse } from 'next/server';
import Papa from 'papaparse';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { defaultScraperProvider } from '@/lib/scraper/adapter';
import { lookupKnownCompetitorBrand } from '@/lib/marketplace/known-competitor-brands';
import { hasPermission } from '@/lib/permissions';
import { generateCsvString } from '@/lib/exports/csv';
import { buildXlsxBuffer, parseXlsxRows } from '@/lib/exports/xlsx';
import {
  parseJsonBody,
  ValidationError,
  validationErrorResponse,
  bulkImportBodySchema,
} from '@/lib/validation';

const SAMPLE_CATALOG_ROWS = [
  {
    marketplace: 'AMAZON_IN',
    identifier: 'B0DEMO101A',
    title: 'SampleAudio WaveBuds Wireless Earbuds',
    brand: 'SampleAudio',
    sku: 'SA-WB-101',
    type: 'own',
  },
  {
    marketplace: 'AMAZON_IN',
    identifier: 'B0DEMO201B',
    title: 'PeerBrand AirPods-Style Buds Pro',
    brand: 'PeerBrand',
    sku: 'PB-PRO-201',
    type: 'competitor',
  },
  {
    marketplace: 'FLIPKART',
    identifier: 'FSNDEMO301A',
    title: 'SampleAudio Pulse Smartwatch',
    brand: 'SampleAudio',
    sku: 'SA-WATCH-301',
    type: 'own',
  },
  {
    marketplace: 'FLIPKART',
    identifier: 'FSNDEMO302B',
    title: 'RivalFit Active Watch',
    brand: 'RivalFit',
    sku: 'RF-WATCH-302',
    type: 'competitor',
  },
];

const SAMPLE_MAPPING_ROWS = [
  {
    our_identifier: 'B0DEMO101A',
    our_marketplace: 'AMAZON_IN',
    our_brand: 'SampleAudio',
    competitor_identifier: 'B0DEMO201B',
    competitor_marketplace: 'AMAZON_IN',
    competitor_brand: 'PeerBrand',
  },
  {
    our_identifier: 'FSNDEMO301A',
    our_marketplace: 'FLIPKART',
    our_brand: 'SampleAudio',
    competitor_identifier: 'FSNDEMO302B',
    competitor_marketplace: 'FLIPKART',
    competitor_brand: 'RivalFit',
  },
];

function normalizeRowKeys(row: Record<string, any>): Record<string, any> {
  const normalized: Record<string, any> = {};
  for (const [k, v] of Object.entries(row)) {
    const key = String(k).trim().toLowerCase().replace(/\s+/g, '_');
    normalized[key] = v;
  }
  return normalized;
}

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);
  if (!auth) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });

  const template = req.nextUrl.searchParams.get('template') === 'mapping' ? 'mapping' : 'catalog';
  const format = req.nextUrl.searchParams.get('format') === 'xlsx' ? 'xlsx' : 'csv';
  const sampleRows = template === 'mapping' ? SAMPLE_MAPPING_ROWS : SAMPLE_CATALOG_ROWS;
  const filename = `marketpulse-${template}-template.${format}`;

  if (format === 'xlsx') {
    const buffer = await buildXlsxBuffer(template === 'mapping' ? 'Mapping Template' : 'Catalog Template', sampleRows);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  }

  return new NextResponse(generateCsvString(sampleRows), {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    }

    if (!hasPermission(auth.membership.role, 'edit_catalog')) {
      return NextResponse.json(
        { error: { message: 'Reviewers have read-only access. Only Admins and Editors can import products.' } },
        { status: 403 }
      );
    }

    let rows: Array<Record<string, any>> = [];
    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const form = await req.formData();
      const file = form.get('file');
      if (!(file instanceof File)) {
        return NextResponse.json({ error: { message: 'Upload a valid .csv or .xlsx file.' } }, { status: 400 });
      }
      const fileName = (file.name || '').toLowerCase();
      const bytes = Buffer.from(await file.arrayBuffer());
      if (fileName.endsWith('.xlsx')) {
        rows = (await parseXlsxRows(bytes)).map(normalizeRowKeys);
      } else {
        const parsed = Papa.parse(bytes.toString('utf-8'), { header: true, skipEmptyLines: true });
        rows = (Array.isArray(parsed.data) ? parsed.data : []).map((r: any) => normalizeRowKeys(r || {}));
      }
      if (rows.length === 0) {
        return NextResponse.json({ error: { message: 'Uploaded file contained no data rows.' } }, { status: 400 });
      }
    } else {
      const body = await parseJsonBody(req, bulkImportBodySchema);
      rows = body.rows.map(normalizeRowKeys);
    }

    const validRows: any[] = [];
    const invalidRows: any[] = [];
    const duplicateRows: any[] = [];

    // Fetch existing identifiers in workspace for deduplication
    const existingProducts = await prisma.product.findMany({
      where: { workspaceId: auth.workspace.id },
      select: { marketplace: true, identifier: true },
    });

    const existingSet = new Set(
      existingProducts.map((p) => `${p.marketplace}:${p.identifier}`)
    );

    const seenInBatch = new Set<string>();
    let mappingsCreated = 0;

    for (let index = 0; index < rows.length; index++) {
      const row = rows[index] as Record<string, any>;
      
      // Check if row is a competitor mapping row
      const isMappingRow = Boolean(
        (row.our_identifier || row.our_asin || row.our_fsn || row.our_sku) &&
        (row.competitor_identifier || row.competitor_asin || row.competitor_fsn || row.competitor_brand)
      );

      if (isMappingRow) {
        const ourMarketplace = String(row.our_marketplace || row.marketplace || 'AMAZON_IN').toUpperCase().trim();
        const ourId = String(row.our_identifier || row.our_asin || row.our_fsn || row.our_sku || '').toUpperCase().trim();
        const compMarketplace = String(row.competitor_marketplace || row.marketplace || 'AMAZON_IN').toUpperCase().trim();
        const compId = String(row.competitor_identifier || row.competitor_asin || row.competitor_fsn || '').toUpperCase().trim();
        const suppliedBrand = String(row.competitor_brand || '').trim();
        const compBrand = suppliedBrand || lookupKnownCompetitorBrand(compId) || 'Competitor';

        if (!ourId || !compId) {
          invalidRows.push({ row: index + 1, error: 'Both our_identifier and competitor_identifier are required for mapping', data: row });
          continue;
        }

        try {
          // Find or create our product
          let ourProduct = await prisma.product.findUnique({
            where: {
              workspaceId_marketplace_identifier: {
                workspaceId: auth.workspace.id,
                marketplace: ourMarketplace,
                identifier: ourId,
              },
            },
          });

          if (!ourProduct) {
            ourProduct = await prisma.product.create({
              data: {
                workspaceId: auth.workspace.id,
                marketplace: ourMarketplace,
                identifier: ourId,
                title: `${ourMarketplace} Item ${ourId}`,
                brand: (row.our_brand || 'Our Brand').trim(),
                sku: row.our_sku ? String(row.our_sku).trim() : null,
                productType: 'own',
                createdBy: auth.user.id,
              },
            });
          }

          // Find or create competitor product
          let compProduct = await prisma.product.findUnique({
            where: {
              workspaceId_marketplace_identifier: {
                workspaceId: auth.workspace.id,
                marketplace: compMarketplace,
                identifier: compId,
              },
            },
          });

          if (!compProduct) {
            compProduct = await prisma.product.create({
              data: {
                workspaceId: auth.workspace.id,
                marketplace: compMarketplace,
                identifier: compId,
                title: `${compBrand} Item ${compId}`,
                brand: compBrand,
                productType: 'competitor',
                createdBy: auth.user.id,
              },
            });
          }

          const existingListing = await prisma.competitorMapping.findFirst({
            where: {
              workspaceId: auth.workspace.id,
              competitorProductId: compProduct.id,
              status: 'active',
              NOT: { ourProductId: ourProduct.id },
            },
          });
          if (existingListing) {
            duplicateRows.push({ row: index + 1, error: 'Competitor listing is already mapped', data: row });
            continue;
          }

          // Upsert mapping
          await prisma.competitorMapping.upsert({
            where: {
              workspaceId_ourProductId_competitorProductId: {
                workspaceId: auth.workspace.id,
                ourProductId: ourProduct.id,
                competitorProductId: compProduct.id,
              },
            },
            update: { competitorBrand: compBrand, status: 'active' },
            create: {
              workspaceId: auth.workspace.id,
              ourProductId: ourProduct.id,
              competitorProductId: compProduct.id,
              competitorBrand: compBrand,
              status: 'active',
            },
          });

          mappingsCreated++;
        } catch (mErr: any) {
          invalidRows.push({ row: index + 1, error: mErr.message, data: row });
        }
        continue;
      }

      // Standard Product Row
      const marketplace = (row.marketplace || 'AMAZON_IN').toUpperCase().trim();
      const identifier = (row.identifier || row.asin || row.fsn || '').toUpperCase().trim();
      const title = (row.title || `${marketplace} Item ${identifier}`).trim();
      const brand = (row.brand || '').trim();
      const sku = (row.sku || '').trim();
      const productType = (row.productType || row.type || 'own').toLowerCase() === 'competitor' ? 'competitor' : 'own';
      const floorPrice = row.targetPriceFloor || row.target_price_floor;

      if (!identifier) {
        invalidRows.push({ row: index + 1, error: 'Identifier is missing', data: row });
        continue;
      }

      // Format validation
      const validation = defaultScraperProvider.validateTarget({
        marketplace,
        identifier,
        pincode: '560001',
      });

      if (!validation.valid) {
        invalidRows.push({ row: index + 1, error: validation.error, data: row });
        continue;
      }

      const key = `${marketplace}:${identifier}`;
      if (existingSet.has(key) || seenInBatch.has(key)) {
        duplicateRows.push({ row: index + 1, identifier, marketplace, reason: 'Already exists in workspace or batch' });
        continue;
      }

      seenInBatch.add(key);
      validRows.push({
        workspaceId: auth.workspace.id,
        marketplace,
        identifier,
        title,
        brand,
        sku: sku || null,
        productType,
        targetPriceFloorMinor: floorPrice ? Math.round(parseFloat(floorPrice) * 100) : null,
        createdBy: auth.user.id,
      });
    }

    // Persist valid rows
    let insertedCount = 0;
    if (validRows.length > 0) {
      await prisma.product.createMany({
        data: validRows,
      });
      insertedCount = validRows.length;
    }

    return NextResponse.json({
      data: {
        totalRows: rows.length,
        insertedCount,
        mappingsCreated,
        duplicatesCount: duplicateRows.length,
        invalidCount: invalidRows.length,
        invalidRows,
        duplicateRows,
      },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

