import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { defaultScraperProvider } from '@/lib/scraper/adapter';

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthContext(req);
    if (!auth) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
    }

    const { rows } = await req.json();

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json(
        { error: { message: 'Input must be an array of product rows' } },
        { status: 400 }
      );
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

    for (let index = 0; index < rows.length; index++) {
      const row = rows[index];
      const marketplace = (row.marketplace || 'AMAZON_IN').toUpperCase().trim();
      const identifier = (row.identifier || row.asin || row.fsn || '').toUpperCase().trim();
      const title = (row.title || `${marketplace} Item ${identifier}`).trim();
      const brand = (row.brand || '').trim();
      const sku = (row.sku || '').trim();
      const productType = (row.productType || row.type || 'own').toLowerCase() === 'competitor' ? 'competitor' : 'own';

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
        sku,
        productType,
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
        duplicatesCount: duplicateRows.length,
        invalidCount: invalidRows.length,
        invalidRows,
        duplicateRows,
      },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    return NextResponse.json({ error: { message: error.message } }, { status: 500 });
  }
}

