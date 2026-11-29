import test from 'node:test';
import assert from 'node:assert/strict';

// Test CSV parser logic that mirrors bulk-import
function parseCsv(content) {
  const lines = content.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length < 2) return { headers: [], rows: [] };
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/['"]/g, ''));
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/^["']|["']$/g, ''));
    if (values.every(v => !v)) continue;
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx] || '';
    });
    rows.push(row);
  }
  return { headers, rows };
}

test('CSV Parser handles both standard catalog format and competitor mapping format', () => {
  // Test 1: Standard catalog CSV
  const catalogCsv = `marketplace,identifier,title,brand,sku,product_type,floor_price
amazon,B0FF4RRGB3,Dual Ortho Grey Mattress,MarketPulse,DUAL-ORTHO-01,MATTRESS,11000
flipkart,SEDG574YHD837261,Dual Ortho Mattress,MarketPulse,DUAL-ORTHO-FK,MATTRESS,10500`;

  const parsedCatalog = parseCsv(catalogCsv);
  assert.equal(parsedCatalog.rows.length, 2);
  assert.equal(parsedCatalog.rows[0].identifier, 'B0FF4RRGB3');
  assert.equal(parsedCatalog.rows[0].marketplace, 'amazon');

  // Test 2: Competitor mapping CSV
  const mappingCsv = `our_identifier,competitor_brand,competitor_identifier
B0FF4RRGB3,Centuary,B0CBFR2JQ2
B0FF4RRGB3,Coirfit,B07QHLC243
B0FF4RRGB3,Wakeup India,B0FTVWBC2V
B0FF4RRGB3,Spring Tek,B0G3XJ83C9`;

  const parsedMapping = parseCsv(mappingCsv);
  assert.equal(parsedMapping.rows.length, 4);
  assert.equal(parsedMapping.rows[0].our_identifier, 'B0FF4RRGB3');
  assert.equal(parsedMapping.rows[0].competitor_brand, 'Centuary');
  assert.equal(parsedMapping.rows[0].competitor_identifier, 'B0CBFR2JQ2');
  assert.equal(parsedMapping.rows[1].competitor_brand, 'Coirfit');
});

test('Competitor mapping row detection recognizes alias columns', () => {
  const aliasedCsv = `our_asin,competitor_brand,comp_asin
B0FF4RRGB3,Sleepwell,B0HFNSK17Y`;

  const parsed = parseCsv(aliasedCsv);
  const row = parsed.rows[0];
  const ourId = row.our_identifier || row.our_asin || row.our_fsn;
  const compId = row.competitor_identifier || row.comp_asin || row.comp_fsn;
  const brand = row.competitor_brand || row.comp_brand;

  assert.equal(ourId, 'B0FF4RRGB3');
  assert.equal(brand, 'Sleepwell');
  assert.equal(compId, 'B0HFNSK17Y');
});
