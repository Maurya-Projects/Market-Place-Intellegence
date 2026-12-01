export interface InsightSnapshot {
  pincode: string;
  sellingPriceMinor: number;
  mrpMinor: number;
  discountPct: number;
  rating: number;
  reviewCount: number;
  availabilityStatus: string;
  buyboxStatus?: string | null;
  capturedAt: Date | string;
}

export interface InsightProduct {
  id: string;
  marketplace: string;
  identifier: string;
  title: string;
  brand: string | null;
  sku: string | null;
  productType: string;
  snapshots: InsightSnapshot[];
}

export interface InsightMapping {
  id: string;
  ourProductId: string;
  competitorProductId: string;
  competitorBrand: string | null;
}

export interface InsightPincode {
  pincode: string;
  label: string | null;
  isDefault: boolean;
}

export interface InsightReview {
  sentimentTag: string | null;
  rating: number;
}

export interface PortfolioInsightsInput {
  now?: Date;
  products: InsightProduct[];
  mappings: InsightMapping[];
  pincodes: InsightPincode[];
  reviews: InsightReview[];
  openAlertsCount: number;
}

export interface CompetitorLeaderboardRow {
  brand: string;
  mappedCount: number;
  cheaperThanUsCount: number;
  costlierThanUsCount: number;
  parityCount: number;
  avgPriceGapPct: number;
  avgPriceGapMinor: number;
  avgRating: number;
  oosCount: number;
}

export interface MarketplaceRollupRow {
  marketplace: string;
  ownCount: number;
  competitorCount: number;
  avgPriceMinor: number;
  avgDiscountPct: number;
  avgRating: number;
  undercutCount: number;
  freshCount: number;
}

export interface OpportunityRow {
  productId: string;
  title: string;
  brand: string | null;
  marketplace: string;
  identifier: string;
  ourPriceMinor: number;
  compBrand: string;
  compPriceMinor: number | null;
  gapMinor: number;
  gapPct: number;
  type: 'undercut' | 'comp_oos' | 'leading';
  pincode: string;
  capturedAt: string;
}

export interface PincodeSummaryRow {
  pincode: string;
  label: string | null;
  isDefault: boolean;
  observedOwnCount: number;
  observedCompCount: number;
  inStockCount: number;
  outOfStockCount: number;
  avgPriceMinor: number;
  lastCapturedAt: string | null;
}

export interface PincodeMatrixRow {
  id: string;
  title: string;
  brand: string | null;
  marketplace: string;
  identifier: string;
  byPincode: Record<
    string,
    {
      priceMinor: number | null;
      availabilityStatus: string;
      capturedAt: string | null;
    }
  >;
  minPriceMinor: number | null;
  maxPriceMinor: number | null;
  spreadMinor: number;
}

export interface PortfolioInsightsResult {
  catalog: {
    ownCount: number;
    competitorCount: number;
    mappedOwnCount: number;
    unmappedOwnCount: number;
    unfetchedOwnCount: number;
    freshCount: number;
    staleCount: number;
    openAlertsCount: number;
    reviewsTotal: number;
    positiveReviews: number;
    neutralReviews: number;
    negativeReviews: number;
  };
  pricePosition: {
    winningCount: number;
    parityCount: number;
    undercutCount: number;
    noComparisonCount: number;
    buyBoxWonCount: number;
    buyBoxLostCount: number;
    buyBoxUnknownCount: number;
    avgOwnDiscountPct: number;
    avgOwnRating: number;
  };
  stockHealth: {
    ownInStock: number;
    ownLimited: number;
    ownOutOfStock: number;
    ownUnknown: number;
    compOutOfStockOpportunities: number;
  };
  marketplaceBreakdown: MarketplaceRollupRow[];
  competitorLeaderboard: CompetitorLeaderboardRow[];
  topOpportunities: OpportunityRow[];
  pincodeSummary: PincodeSummaryRow[];
  pincodeMatrixRows: PincodeMatrixRow[];
}

const FRESH_WINDOW_MS = 24 * 60 * 60 * 1000;

function pickLatestSnapshot(snapshots: InsightSnapshot[]): InsightSnapshot | null {
  if (!snapshots.length) return null;
  return snapshots.reduce((latest, curr) =>
    new Date(curr.capturedAt).getTime() > new Date(latest.capturedAt).getTime() ? curr : latest
  );
}

function indexLatestByPincode(snapshots: InsightSnapshot[]): Map<string, InsightSnapshot> {
  const map = new Map<string, InsightSnapshot>();
  for (const s of snapshots) {
    const prev = map.get(s.pincode);
    if (!prev || new Date(s.capturedAt).getTime() > new Date(prev.capturedAt).getTime()) {
      map.set(s.pincode, s);
    }
  }
  return map;
}

function isWithinParityBand(gapMinor: number, ownPriceMinor: number): boolean {
  // ±2% parity threshold using integer math
  return Math.abs(gapMinor) * 100 <= ownPriceMinor * 2;
}

/**
 * Computes deterministic, tenant-safe portfolio intelligence rollups from workspace catalog,
 * snapshots, competitor mappings, pincodes, alerts, and reviews.
 */
export function buildPortfolioInsights(input: PortfolioInsightsInput): PortfolioInsightsResult {
  const nowMs = (input.now ?? new Date()).getTime();
  const productById = new Map(input.products.map((p) => [p.id, p]));
  const latestByProductId = new Map<string, InsightSnapshot | null>();
  const pincodeSnapMapByProductId = new Map<string, Map<string, InsightSnapshot>>();

  let freshCount = 0;
  let staleCount = 0;

  for (const p of input.products) {
    const latest = pickLatestSnapshot(p.snapshots);
    latestByProductId.set(p.id, latest);
    pincodeSnapMapByProductId.set(p.id, indexLatestByPincode(p.snapshots));
    if (latest) {
      const ageMs = nowMs - new Date(latest.capturedAt).getTime();
      if (ageMs < FRESH_WINDOW_MS) freshCount++;
      else staleCount++;
    }
  }

  const ownProducts = input.products.filter((p) => p.productType === 'own');
  const compProducts = input.products.filter((p) => p.productType === 'competitor');

  // Group mappings by ourProductId
  const mappingsByOwnId = new Map<string, InsightMapping[]>();
  for (const m of input.mappings) {
    if (!productById.has(m.ourProductId) || !productById.has(m.competitorProductId)) continue;
    const list = mappingsByOwnId.get(m.ourProductId) ?? [];
    list.push(m);
    mappingsByOwnId.set(m.ourProductId, list);
  }

  let mappedOwnCount = 0;
  let unfetchedOwnCount = 0;
  let winningCount = 0;
  let parityCount = 0;
  let undercutCount = 0;
  let noComparisonCount = 0;
  let buyBoxWonCount = 0;
  let buyBoxLostCount = 0;
  let buyBoxUnknownCount = 0;
  let ownDiscountSum = 0;
  let ownDiscountCount = 0;
  let ownRatingSum = 0;
  let ownRatingCount = 0;
  let ownInStock = 0;
  let ownLimited = 0;
  let ownOutOfStock = 0;
  let ownUnknown = 0;
  let compOutOfStockOpportunities = 0;

  const undercutOwnIds = new Set<string>();
  const opportunities: OpportunityRow[] = [];

  // Competitor leaderboard accumulators
  const brandStats = new Map<
    string,
    {
      mappedCount: number;
      cheaperThanUsCount: number;
      costlierThanUsCount: number;
      parityCount: number;
      gapMinorSum: number;
      gapPctSum: number;
      gapCount: number;
      ratingSum: number;
      ratingCount: number;
      oosCount: number;
    }
  >();

  for (const own of ownProducts) {
    const mappings = mappingsByOwnId.get(own.id) ?? [];
    if (mappings.length > 0) mappedOwnCount++;

    const ownSnap = latestByProductId.get(own.id) ?? null;
    if (!ownSnap) {
      unfetchedOwnCount++;
      noComparisonCount++;
      ownUnknown++;
      continue;
    }

    if (ownSnap.availabilityStatus === 'IN_STOCK') ownInStock++;
    else if (ownSnap.availabilityStatus === 'LIMITED_STOCK') ownLimited++;
    else if (ownSnap.availabilityStatus === 'OUT_OF_STOCK') ownOutOfStock++;
    else ownUnknown++;

    if (ownSnap.buyboxStatus === 'WON') buyBoxWonCount++;
    else if (ownSnap.buyboxStatus === 'LOST') buyBoxLostCount++;
    else buyBoxUnknownCount++;

    if (ownSnap.discountPct > 0) {
      ownDiscountSum += ownSnap.discountPct;
      ownDiscountCount++;
    }
    if (ownSnap.rating > 0) {
      ownRatingSum += ownSnap.rating;
      ownRatingCount++;
    }

    let cheapestComp: {
      brand: string;
      priceMinor: number;
      gapMinor: number;
      gapPct: number;
    } | null = null;
    let hasCompOos = false;
    let firstOosBrand = '';

    for (const m of mappings) {
      const compProd = productById.get(m.competitorProductId)!;
      const compSnap = latestByProductId.get(compProd.id) ?? null;
      const brandKey = (m.competitorBrand || compProd.brand || 'Unknown').trim() || 'Unknown';

      const bStat = brandStats.get(brandKey) ?? {
        mappedCount: 0,
        cheaperThanUsCount: 0,
        costlierThanUsCount: 0,
        parityCount: 0,
        gapMinorSum: 0,
        gapPctSum: 0,
        gapCount: 0,
        ratingSum: 0,
        ratingCount: 0,
        oosCount: 0,
      };
      bStat.mappedCount++;

      if (compSnap) {
        if (compSnap.availabilityStatus === 'OUT_OF_STOCK') {
          bStat.oosCount++;
          if (ownSnap.availabilityStatus === 'IN_STOCK' && !hasCompOos) {
            hasCompOos = true;
            firstOosBrand = brandKey;
          }
        }
        if (compSnap.rating > 0) {
          bStat.ratingSum += compSnap.rating;
          bStat.ratingCount++;
        }
        if (ownSnap.sellingPriceMinor > 0 && compSnap.sellingPriceMinor > 0) {
          const gapMinor = compSnap.sellingPriceMinor - ownSnap.sellingPriceMinor;
          const gapPct = Math.round((gapMinor * 100) / ownSnap.sellingPriceMinor);
          bStat.gapMinorSum += gapMinor;
          bStat.gapPctSum += gapPct;
          bStat.gapCount++;

          if (isWithinParityBand(gapMinor, ownSnap.sellingPriceMinor)) {
            bStat.parityCount++;
          } else if (gapMinor < 0) {
            bStat.cheaperThanUsCount++;
          } else {
            bStat.costlierThanUsCount++;
          }

          if (!cheapestComp || compSnap.sellingPriceMinor < cheapestComp.priceMinor) {
            cheapestComp = {
              brand: brandKey,
              priceMinor: compSnap.sellingPriceMinor,
              gapMinor,
              gapPct,
            };
          }
        }
      }

      brandStats.set(brandKey, bStat);
    }

    if (hasCompOos) {
      compOutOfStockOpportunities++;
    }

    if (!cheapestComp || ownSnap.sellingPriceMinor <= 0) {
      noComparisonCount++;
      if (hasCompOos) {
        opportunities.push({
          productId: own.id,
          title: own.title,
          brand: own.brand,
          marketplace: own.marketplace,
          identifier: own.identifier,
          ourPriceMinor: ownSnap.sellingPriceMinor,
          compBrand: firstOosBrand,
          compPriceMinor: null,
          gapMinor: 0,
          gapPct: 0,
          type: 'comp_oos',
          pincode: ownSnap.pincode,
          capturedAt: new Date(ownSnap.capturedAt).toISOString(),
        });
      }
      continue;
    }

    if (isWithinParityBand(cheapestComp.gapMinor, ownSnap.sellingPriceMinor)) {
      parityCount++;
      if (hasCompOos) {
        opportunities.push({
          productId: own.id,
          title: own.title,
          brand: own.brand,
          marketplace: own.marketplace,
          identifier: own.identifier,
          ourPriceMinor: ownSnap.sellingPriceMinor,
          compBrand: firstOosBrand,
          compPriceMinor: cheapestComp.priceMinor,
          gapMinor: cheapestComp.gapMinor,
          gapPct: cheapestComp.gapPct,
          type: 'comp_oos',
          pincode: ownSnap.pincode,
          capturedAt: new Date(ownSnap.capturedAt).toISOString(),
        });
      }
    } else if (cheapestComp.gapMinor < 0) {
      undercutCount++;
      undercutOwnIds.add(own.id);
      opportunities.push({
        productId: own.id,
        title: own.title,
        brand: own.brand,
        marketplace: own.marketplace,
        identifier: own.identifier,
        ourPriceMinor: ownSnap.sellingPriceMinor,
        compBrand: cheapestComp.brand,
        compPriceMinor: cheapestComp.priceMinor,
        gapMinor: cheapestComp.gapMinor,
        gapPct: cheapestComp.gapPct,
        type: 'undercut',
        pincode: ownSnap.pincode,
        capturedAt: new Date(ownSnap.capturedAt).toISOString(),
      });
    } else {
      winningCount++;
      opportunities.push({
        productId: own.id,
        title: own.title,
        brand: own.brand,
        marketplace: own.marketplace,
        identifier: own.identifier,
        ourPriceMinor: ownSnap.sellingPriceMinor,
        compBrand: hasCompOos ? firstOosBrand : cheapestComp.brand,
        compPriceMinor: cheapestComp.priceMinor,
        gapMinor: cheapestComp.gapMinor,
        gapPct: cheapestComp.gapPct,
        type: hasCompOos ? 'comp_oos' : 'leading',
        pincode: ownSnap.pincode,
        capturedAt: new Date(ownSnap.capturedAt).toISOString(),
      });
    }
  }

  // Sort opportunities: undercuts first (most negative gap), then comp_oos, then leading
  const priorityOrder = { undercut: 0, comp_oos: 1, leading: 2 };
  opportunities.sort((a, b) => {
    const pDiff = priorityOrder[a.type] - priorityOrder[b.type];
    if (pDiff !== 0) return pDiff;
    if (a.type === 'undercut') return a.gapMinor - b.gapMinor;
    return b.gapMinor - a.gapMinor;
  });

  // Marketplace Rollup
  const marketplaces = Array.from(new Set(['AMAZON_IN', 'FLIPKART', ...input.products.map((p) => p.marketplace)]));
  const marketplaceBreakdown: MarketplaceRollupRow[] = marketplaces
    .map((mp) => {
      const mpProducts = input.products.filter((p) => p.marketplace === mp);
      const mpOwn = mpProducts.filter((p) => p.productType === 'own');
      const mpComp = mpProducts.filter((p) => p.productType === 'competitor');

      let priceSum = 0;
      let priceCount = 0;
      let discSum = 0;
      let discCount = 0;
      let ratSum = 0;
      let ratCount = 0;
      let mpFresh = 0;
      let mpUndercut = 0;

      for (const p of mpOwn) {
        const snap = latestByProductId.get(p.id);
        if (undercutOwnIds.has(p.id)) mpUndercut++;
        if (!snap) continue;
        if (snap.sellingPriceMinor > 0) {
          priceSum += snap.sellingPriceMinor;
          priceCount++;
        }
        if (snap.discountPct > 0) {
          discSum += snap.discountPct;
          discCount++;
        }
        if (snap.rating > 0) {
          ratSum += snap.rating;
          ratCount++;
        }
      }
      for (const p of mpProducts) {
        const snap = latestByProductId.get(p.id);
        if (snap && nowMs - new Date(snap.capturedAt).getTime() < FRESH_WINDOW_MS) {
          mpFresh++;
        }
      }

      return {
        marketplace: mp,
        ownCount: mpOwn.length,
        competitorCount: mpComp.length,
        avgPriceMinor: priceCount > 0 ? Math.round(priceSum / priceCount) : 0,
        avgDiscountPct: discCount > 0 ? Math.round(discSum / discCount) : 0,
        avgRating: ratCount > 0 ? Number((ratSum / ratCount).toFixed(1)) : 0,
        undercutCount: mpUndercut,
        freshCount: mpFresh,
      };
    })
    .filter((row) => row.ownCount > 0 || row.competitorCount > 0);

  // Competitor Leaderboard
  const competitorLeaderboard: CompetitorLeaderboardRow[] = Array.from(brandStats.entries())
    .map(([brand, s]) => ({
      brand,
      mappedCount: s.mappedCount,
      cheaperThanUsCount: s.cheaperThanUsCount,
      costlierThanUsCount: s.costlierThanUsCount,
      parityCount: s.parityCount,
      avgPriceGapMinor: s.gapCount > 0 ? Math.round(s.gapMinorSum / s.gapCount) : 0,
      avgPriceGapPct: s.gapCount > 0 ? Math.round(s.gapPctSum / s.gapCount) : 0,
      avgRating: s.ratingCount > 0 ? Number((s.ratingSum / s.ratingCount).toFixed(1)) : 0,
      oosCount: s.oosCount,
    }))
    .sort((a, b) => {
      if (b.cheaperThanUsCount !== a.cheaperThanUsCount) {
        return b.cheaperThanUsCount - a.cheaperThanUsCount;
      }
      return b.mappedCount - a.mappedCount;
    });

  // Pincode Summary & Matrix Rows
  const pincodeList = input.pincodes.slice().sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  const pincodeSummary: PincodeSummaryRow[] = pincodeList.map((pin) => {
    let observedOwnCount = 0;
    let observedCompCount = 0;
    let inStockCount = 0;
    let outOfStockCount = 0;
    let priceSum = 0;
    let priceCount = 0;
    let lastTs = 0;

    for (const p of input.products) {
      const snap = pincodeSnapMapByProductId.get(p.id)?.get(pin.pincode);
      if (!snap) continue;
      if (p.productType === 'own') {
        observedOwnCount++;
        if (snap.availabilityStatus === 'IN_STOCK') inStockCount++;
        else if (snap.availabilityStatus === 'OUT_OF_STOCK') outOfStockCount++;
        if (snap.sellingPriceMinor > 0) {
          priceSum += snap.sellingPriceMinor;
          priceCount++;
        }
      } else {
        observedCompCount++;
      }
      const ts = new Date(snap.capturedAt).getTime();
      if (ts > lastTs) lastTs = ts;
    }

    return {
      pincode: pin.pincode,
      label: pin.label,
      isDefault: pin.isDefault,
      observedOwnCount,
      observedCompCount,
      inStockCount,
      outOfStockCount,
      avgPriceMinor: priceCount > 0 ? Math.round(priceSum / priceCount) : 0,
      lastCapturedAt: lastTs > 0 ? new Date(lastTs).toISOString() : null,
    };
  });

  const pincodeMatrixRows: PincodeMatrixRow[] = ownProducts.map((own) => {
    const pinMap = pincodeSnapMapByProductId.get(own.id) ?? new Map<string, InsightSnapshot>();
    const byPincode: PincodeMatrixRow['byPincode'] = {};
    const validPrices: number[] = [];

    for (const pin of pincodeList) {
      const snap = pinMap.get(pin.pincode);
      if (snap) {
        byPincode[pin.pincode] = {
          priceMinor: snap.sellingPriceMinor > 0 ? snap.sellingPriceMinor : null,
          availabilityStatus: snap.availabilityStatus,
          capturedAt: new Date(snap.capturedAt).toISOString(),
        };
        if (snap.sellingPriceMinor > 0) validPrices.push(snap.sellingPriceMinor);
      } else {
        byPincode[pin.pincode] = {
          priceMinor: null,
          availabilityStatus: 'UNFETCHED',
          capturedAt: null,
        };
      }
    }

    const minPriceMinor = validPrices.length > 0 ? Math.min(...validPrices) : null;
    const maxPriceMinor = validPrices.length > 0 ? Math.max(...validPrices) : null;
    const spreadMinor =
      minPriceMinor !== null && maxPriceMinor !== null ? maxPriceMinor - minPriceMinor : 0;

    return {
      id: own.id,
      title: own.title,
      brand: own.brand,
      marketplace: own.marketplace,
      identifier: own.identifier,
      byPincode,
      minPriceMinor,
      maxPriceMinor,
      spreadMinor,
    };
  });

  // Review rollup
  let positiveReviews = 0;
  let neutralReviews = 0;
  let negativeReviews = 0;
  for (const r of input.reviews) {
    const tag = (r.sentimentTag || '').toUpperCase();
    if (tag === 'POSITIVE') positiveReviews++;
    else if (tag === 'NEGATIVE') negativeReviews++;
    else neutralReviews++;
  }

  return {
    catalog: {
      ownCount: ownProducts.length,
      competitorCount: compProducts.length,
      mappedOwnCount,
      unmappedOwnCount: ownProducts.length - mappedOwnCount,
      unfetchedOwnCount,
      freshCount,
      staleCount,
      openAlertsCount: input.openAlertsCount,
      reviewsTotal: input.reviews.length,
      positiveReviews,
      neutralReviews,
      negativeReviews,
    },
    pricePosition: {
      winningCount,
      parityCount,
      undercutCount,
      noComparisonCount,
      buyBoxWonCount,
      buyBoxLostCount,
      buyBoxUnknownCount,
      avgOwnDiscountPct: ownDiscountCount > 0 ? Math.round(ownDiscountSum / ownDiscountCount) : 0,
      avgOwnRating: ownRatingCount > 0 ? Number((ownRatingSum / ownRatingCount).toFixed(1)) : 0,
    },
    stockHealth: {
      ownInStock,
      ownLimited,
      ownOutOfStock,
      ownUnknown,
      compOutOfStockOpportunities,
    },
    marketplaceBreakdown,
    competitorLeaderboard,
    topOpportunities: opportunities.slice(0, 8),
    pincodeSummary,
    pincodeMatrixRows,
  };
}
