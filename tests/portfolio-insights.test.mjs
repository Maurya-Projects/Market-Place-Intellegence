import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPortfolioInsights } from '../src/lib/insights/portfolio.ts';

const NOW = new Date('2026-11-30T12:00:00Z');
const FRESH_DATE = new Date('2026-11-30T08:00:00Z'); // 4h old
const STALE_DATE = new Date('2026-11-28T10:00:00Z'); // 50h old

test('buildPortfolioInsights handles empty workspace without NaN or errors', () => {
  const res = buildPortfolioInsights({
    now: NOW,
    products: [],
    mappings: [],
    pincodes: [],
    reviews: [],
    openAlertsCount: 0,
  });

  assert.equal(res.catalog.ownCount, 0);
  assert.equal(res.catalog.competitorCount, 0);
  assert.equal(res.catalog.freshCount, 0);
  assert.equal(res.catalog.staleCount, 0);
  assert.equal(res.pricePosition.winningCount, 0);
  assert.equal(res.pricePosition.undercutCount, 0);
  assert.equal(res.pricePosition.parityCount, 0);
  assert.equal(res.pricePosition.noComparisonCount, 0);
  assert.equal(res.pricePosition.avgOwnDiscountPct, 0);
  assert.equal(res.pricePosition.avgOwnRating, 0);
  assert.deepEqual(res.competitorLeaderboard, []);
  assert.deepEqual(res.topOpportunities, []);
  assert.deepEqual(res.pincodeSummary, []);
  assert.deepEqual(res.pincodeMatrixRows, []);
});

test('buildPortfolioInsights classifies winning, parity (±2%), undercut, and missing comparisons safely', () => {
  const res = buildPortfolioInsights({
    now: NOW,
    pincodes: [{ pincode: '560001', label: 'Bengaluru', isDefault: true }],
    products: [
      {
        id: 'own-win',
        marketplace: 'AMAZON_IN',
        identifier: 'B0WIN11111',
        title: 'Winning SKU',
        brand: 'OurBrand',
        sku: 'SKU-W',
        productType: 'own',
        snapshots: [
          {
            pincode: '560001',
            sellingPriceMinor: 100000,
            mrpMinor: 150000,
            discountPct: 33,
            rating: 4.5,
            reviewCount: 120,
            availabilityStatus: 'IN_STOCK',
            buyboxStatus: 'WON',
            capturedAt: FRESH_DATE,
          },
        ],
      },
      {
        id: 'own-par',
        marketplace: 'AMAZON_IN',
        identifier: 'B0PAR22222',
        title: 'Parity SKU',
        brand: 'OurBrand',
        sku: 'SKU-P',
        productType: 'own',
        snapshots: [
          {
            pincode: '560001',
            sellingPriceMinor: 100000,
            mrpMinor: 125000,
            discountPct: 20,
            rating: 4.0,
            reviewCount: 40,
            availabilityStatus: 'IN_STOCK',
            buyboxStatus: 'UNKNOWN',
            capturedAt: FRESH_DATE,
          },
        ],
      },
      {
        id: 'own-cut',
        marketplace: 'FLIPKART',
        identifier: 'FKCUT33333',
        title: 'Undercut SKU',
        brand: 'OurBrand',
        sku: 'SKU-C',
        productType: 'own',
        snapshots: [
          {
            pincode: '560001',
            sellingPriceMinor: 100000,
            mrpMinor: 120000,
            discountPct: 17,
            rating: 3.8,
            reviewCount: 15,
            availabilityStatus: 'IN_STOCK',
            buyboxStatus: 'LOST',
            capturedAt: STALE_DATE,
          },
        ],
      },
      {
        id: 'own-zero',
        marketplace: 'FLIPKART',
        identifier: 'FKZERO4444',
        title: 'Zero/Unfetched SKU',
        brand: 'OurBrand',
        sku: 'SKU-Z',
        productType: 'own',
        snapshots: [],
      },
      {
        id: 'comp-high',
        marketplace: 'AMAZON_IN',
        identifier: 'B0CMP11111',
        title: 'Comp High',
        brand: 'Coirfit',
        sku: null,
        productType: 'competitor',
        snapshots: [
          {
            pincode: '560001',
            sellingPriceMinor: 120000,
            mrpMinor: 150000,
            discountPct: 20,
            rating: 4.1,
            reviewCount: 80,
            availabilityStatus: 'OUT_OF_STOCK',
            buyboxStatus: 'UNKNOWN',
            capturedAt: FRESH_DATE,
          },
        ],
      },
      {
        id: 'comp-par',
        marketplace: 'AMAZON_IN',
        identifier: 'B0CMP22222',
        title: 'Comp Parity',
        brand: 'Wakefit',
        sku: null,
        productType: 'competitor',
        snapshots: [
          {
            pincode: '560001',
            sellingPriceMinor: 99000, // -1% within 2% parity
            mrpMinor: 120000,
            discountPct: 18,
            rating: 4.3,
            reviewCount: 200,
            availabilityStatus: 'IN_STOCK',
            buyboxStatus: 'WON',
            capturedAt: FRESH_DATE,
          },
        ],
      },
      {
        id: 'comp-cut',
        marketplace: 'FLIPKART',
        identifier: 'FKCMP33333',
        title: 'Comp Undercutter',
        brand: 'Centuary',
        sku: null,
        productType: 'competitor',
        snapshots: [
          {
            pincode: '560001',
            sellingPriceMinor: 85000, // -15% undercut
            mrpMinor: 120000,
            discountPct: 29,
            rating: 4.4,
            reviewCount: 500,
            availabilityStatus: 'IN_STOCK',
            buyboxStatus: 'WON',
            capturedAt: FRESH_DATE,
          },
        ],
      },
    ],
    mappings: [
      { id: 'm1', ourProductId: 'own-win', competitorProductId: 'comp-high', competitorBrand: 'Coirfit' },
      { id: 'm2', ourProductId: 'own-par', competitorProductId: 'comp-par', competitorBrand: 'Wakefit' },
      { id: 'm3', ourProductId: 'own-cut', competitorProductId: 'comp-cut', competitorBrand: 'Centuary' },
    ],
    reviews: [
      { sentimentTag: 'POSITIVE', rating: 5 },
      { sentimentTag: 'NEGATIVE', rating: 1 },
      { sentimentTag: 'NEUTRAL', rating: 3 },
    ],
    openAlertsCount: 2,
  });

  assert.equal(res.catalog.ownCount, 4);
  assert.equal(res.catalog.competitorCount, 3);
  assert.equal(res.catalog.mappedOwnCount, 3);
  assert.equal(res.catalog.unmappedOwnCount, 1);
  assert.equal(res.catalog.unfetchedOwnCount, 1);
  assert.equal(res.catalog.freshCount, 5); // own-win, own-par, comp-high, comp-par, comp-cut
  assert.equal(res.catalog.staleCount, 1); // own-cut

  assert.equal(res.pricePosition.winningCount, 1);
  assert.equal(res.pricePosition.parityCount, 1);
  assert.equal(res.pricePosition.undercutCount, 1);
  assert.equal(res.pricePosition.noComparisonCount, 1);
  assert.equal(res.pricePosition.buyBoxWonCount, 1);
  assert.equal(res.pricePosition.buyBoxLostCount, 1);

  assert.equal(res.stockHealth.ownInStock, 3);
  assert.equal(res.stockHealth.compOutOfStockOpportunities, 1); // comp-high is OOS while own-win is IN_STOCK

  // Marketplace rollup
  const amazon = res.marketplaceBreakdown.find((m) => m.marketplace === 'AMAZON_IN');
  const flipkart = res.marketplaceBreakdown.find((m) => m.marketplace === 'FLIPKART');
  assert.equal(amazon.ownCount, 2);
  assert.equal(amazon.competitorCount, 2);
  assert.equal(flipkart.ownCount, 2);
  assert.equal(flipkart.undercutCount, 1);

  // Competitor leaderboard sorted by threat (cheaperThanUsCount desc)
  assert.equal(res.competitorLeaderboard[0].brand, 'Centuary');
  assert.equal(res.competitorLeaderboard[0].cheaperThanUsCount, 1);
  assert.equal(res.competitorLeaderboard[0].avgPriceGapPct, -15);

  // Top opportunity is undercut SKU first
  assert.equal(res.topOpportunities[0].type, 'undercut');
  assert.equal(res.topOpportunities[0].productId, 'own-cut');
  assert.equal(res.topOpportunities[0].gapMinor, -15000);

  // Reviews rollup
  assert.equal(res.catalog.reviewsTotal, 3);
  assert.equal(res.catalog.positiveReviews, 1);
  assert.equal(res.catalog.negativeReviews, 1);
  assert.equal(res.catalog.neutralReviews, 1);
});

test('buildPortfolioInsights computes multi-pincode spread while ignoring unobserved null pincodes', () => {
  const res = buildPortfolioInsights({
    now: NOW,
    pincodes: [
      { pincode: '560001', label: 'Bengaluru', isDefault: true },
      { pincode: '400001', label: 'Mumbai', isDefault: false },
      { pincode: '110001', label: 'Delhi', isDefault: false },
    ],
    products: [
      {
        id: 'own-multi',
        marketplace: 'AMAZON_IN',
        identifier: 'B0MULTI111',
        title: 'Multi Pincode Mattress',
        brand: 'OurBrand',
        sku: 'SKU-M',
        productType: 'own',
        snapshots: [
          {
            pincode: '560001',
            sellingPriceMinor: 110000,
            mrpMinor: 150000,
            discountPct: 27,
            rating: 4.2,
            reviewCount: 100,
            availabilityStatus: 'IN_STOCK',
            buyboxStatus: 'WON',
            capturedAt: FRESH_DATE,
          },
          {
            pincode: '400001',
            sellingPriceMinor: 125000,
            mrpMinor: 150000,
            discountPct: 17,
            rating: 4.2,
            reviewCount: 100,
            availabilityStatus: 'OUT_OF_STOCK',
            buyboxStatus: 'UNKNOWN',
            capturedAt: FRESH_DATE,
          },
          // 110001 intentionally missing -> must remain null and NOT lower minPriceMinor to 0!
        ],
      },
    ],
    mappings: [],
    reviews: [],
    openAlertsCount: 0,
  });

  const pinRow = res.pincodeMatrixRows[0];
  assert.equal(pinRow.minPriceMinor, 110000);
  assert.equal(pinRow.maxPriceMinor, 125000);
  assert.equal(pinRow.spreadMinor, 15000);
  assert.equal(pinRow.byPincode['110001'].priceMinor, null);

  const blr = res.pincodeSummary.find((p) => p.pincode === '560001');
  const mum = res.pincodeSummary.find((p) => p.pincode === '400001');
  const del = res.pincodeSummary.find((p) => p.pincode === '110001');
  assert.equal(blr.observedOwnCount, 1);
  assert.equal(blr.inStockCount, 1);
  assert.equal(mum.outOfStockCount, 1);
  assert.equal(del.observedOwnCount, 0);
});

test('buildPortfolioInsights guards against zero own sellingPriceMinor without NaN', () => {
  const res = buildPortfolioInsights({
    now: NOW,
    pincodes: [{ pincode: '560001', label: 'Bengaluru', isDefault: true }],
    products: [
      {
        id: 'own-zero-price',
        marketplace: 'AMAZON_IN',
        identifier: 'B0ZEROPRC1',
        title: 'Zero Price Snapshot SKU',
        brand: 'OurBrand',
        sku: null,
        productType: 'own',
        snapshots: [
          {
            pincode: '560001',
            sellingPriceMinor: 0,
            mrpMinor: 0,
            discountPct: 0,
            rating: 0,
            reviewCount: 0,
            availabilityStatus: 'OUT_OF_STOCK',
            capturedAt: FRESH_DATE,
          },
        ],
      },
      {
        id: 'comp-1',
        marketplace: 'AMAZON_IN',
        identifier: 'B0CMP00001',
        title: 'Comp 1',
        brand: 'Wakefit',
        sku: null,
        productType: 'competitor',
        snapshots: [
          {
            pincode: '560001',
            sellingPriceMinor: 100000,
            mrpMinor: 120000,
            discountPct: 17,
            rating: 4.2,
            reviewCount: 50,
            availabilityStatus: 'IN_STOCK',
            capturedAt: FRESH_DATE,
          },
        ],
      },
    ],
    mappings: [{ id: 'mz', ourProductId: 'own-zero-price', competitorProductId: 'comp-1', competitorBrand: 'Wakefit' }],
    reviews: [],
    openAlertsCount: 0,
  });

  assert.equal(res.pricePosition.noComparisonCount, 1);
  assert.equal(Number.isFinite(res.pricePosition.avgOwnDiscountPct), true);
  assert.equal(Number.isFinite(res.pricePosition.avgOwnRating), true);
  assert.equal(res.pincodeMatrixRows[0].spreadMinor, 0);
  assert.equal(res.pincodeMatrixRows[0].minPriceMinor, null);
});
