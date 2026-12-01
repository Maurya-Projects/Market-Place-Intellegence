import test from 'node:test';
import assert from 'node:assert/strict';
import { extractReviewThemes } from '../src/lib/reviews/themes.ts';
import { buildXlsxBuffer, parseXlsxRows } from '../src/lib/exports/xlsx.ts';

test('extractReviewThemes returns empty for no reviews and clusters real defect/praise themes', () => {
  assert.deepEqual(extractReviewThemes([]), []);

  const themes = extractReviewThemes([
    {
      rating: 1,
      title: 'Overheating issue in summer',
      content: 'Gets very warm after 1 hour and uncomfortable heat buildup.',
      sentimentTag: 'NEGATIVE',
    },
    {
      rating: 2,
      title: 'Torn stitching on arrival',
      content: 'Packaging box was damaged and stitching came loose.',
      sentimentTag: 'NEGATIVE',
    },
    {
      rating: 5,
      title: 'Solid build quality & fast delivery',
      content: 'Arrived quickly, sturdy material and good value for money.',
      sentimentTag: 'POSITIVE',
    },
  ]);

  assert.ok(themes.length >= 2);
  const heat = themes.find((t) => t.theme === 'Heating & Thermal');
  assert.ok(heat);
  assert.equal(heat.mentionCount, 1);
  assert.equal(heat.negativeCount, 1);
  assert.equal(heat.negativeSharePct, 100);
});

test('buildXlsxBuffer and parseXlsxRows roundtrip catalog rows accurately', async () => {
  const inputRows = [
    {
      marketplace: 'AMAZON_IN',
      identifier: 'B0DEMO1001',
      title: 'Sample Ergonomic Stand',
      brand: 'SampleBrand A',
      sku: 'SB-1001',
      type: 'own',
    },
    {
      marketplace: 'FLIPKART',
      identifier: 'FSNDEMO2002',
      title: 'Sample Comp Stand',
      brand: 'SampleBrand B',
      sku: 'SB-2002',
      type: 'competitor',
    },
  ];

  const buffer = await buildXlsxBuffer('Catalog', inputRows);
  assert.ok(Buffer.isBuffer(buffer));
  assert.ok(buffer.length > 500);

  const parsed = await parseXlsxRows(buffer);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].marketplace, 'AMAZON_IN');
  assert.equal(parsed[0].identifier, 'B0DEMO1001');
  assert.equal(parsed[1].type, 'competitor');
});
