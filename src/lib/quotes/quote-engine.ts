import { prisma } from '../prisma';

export interface QuoteTargetInput {
  productId: string;
  marketplace: string;
  identifier: string;
  pincodes: string[];
}

export interface QuoteLineItem {
  productId: string;
  marketplace: string;
  identifier: string;
  pincode: string;
  creditsPerTarget: number;
}

export interface QuoteResult {
  quoteId?: string;
  workspaceId: string;
  priceListVersion: string;
  totalUniqueTargets: number;
  marketplaceBreakdown: {
    amazonCount: number;
    flipkartCount: number;
  };
  pincodesCount: number;
  creditsRequired: number;
  currentAvailableCredits: number;
  shortfallCredits: number;
  recommendedPack: {
    id: string;
    name: string;
    credits: number;
    priceMinor: number;
    priceFormatted: string;
  } | null;
  lineItems: QuoteLineItem[];
  expiresAt: Date;
}

/**
 * Calculates a server-authoritative, reproducible quote for scraping a batch of products across pincodes.
 * Enforces deduplication and server-side rates. Client cannot supply trusted pricing.
 */
export async function calculateScrapeQuote(params: {
  workspaceId: string;
  userId: string;
  targets: QuoteTargetInput[];
  includeReviews?: boolean;
  selectedAttributes?: Record<string, boolean>;
}): Promise<QuoteResult> {
  const { workspaceId, userId, targets, includeReviews = false, selectedAttributes } = params;

  // 1. Fetch active price list and rate card
  const priceList = await prisma.priceList.findFirst({
    where: { status: 'active' },
    include: { rates: true },
    orderBy: { createdAt: 'desc' },
  });

  const rates = priceList?.rates ?? [];
  const amazonRate = rates.find((r) => r.marketplace === 'AMAZON_IN')?.creditsPerTarget ?? 5;
  const flipkartRate = rates.find((r) => r.marketplace === 'FLIPKART')?.creditsPerTarget ?? 1;

  // 2. Fetch current wallet balance
  const wallet = await prisma.wallet.findUnique({
    where: { workspaceId },
  });
  const currentAvailableCredits = wallet?.availableCredits ?? 0;

  // 3. Deduplicate targets across (marketplace + normalized identifier + pincode)
  const uniqueKeyMap = new Map<string, QuoteLineItem>();
  let amazonCount = 0;
  let flipkartCount = 0;
  const uniquePincodes = new Set<string>();

  for (const t of targets) {
    const marketplace = t.marketplace.toUpperCase();
    const normalizedId = t.identifier.trim().toUpperCase();
    const pinList = t.pincodes.length > 0 ? t.pincodes : ['560001'];

    for (const rawPin of pinList) {
      const pin = rawPin.trim();
      uniquePincodes.add(pin);

      const targetKey = `${marketplace}:${normalizedId}:${pin}`;
      if (!uniqueKeyMap.has(targetKey)) {
        const baseCost = marketplace.includes('AMAZON') ? amazonRate : flipkartRate;
        const creditsPerTarget = includeReviews ? baseCost * 2 : baseCost;

        uniqueKeyMap.set(targetKey, {
          productId: t.productId,
          marketplace,
          identifier: normalizedId,
          pincode: pin,
          creditsPerTarget,
        });

        if (marketplace.includes('AMAZON')) {
          amazonCount++;
        } else {
          flipkartCount++;
        }
      }
    }
  }

  const lineItems = Array.from(uniqueKeyMap.values());
  const creditsRequired = lineItems.reduce((acc, item) => acc + item.creditsPerTarget, 0);
  const shortfallCredits = Math.max(0, creditsRequired - currentAvailableCredits);

  // 4. Recommend credit pack if shortfall exists
  let recommendedPack = null;
  if (shortfallCredits > 0) {
    const packs = await prisma.creditPack.findMany({
      where: { active: true },
      orderBy: { credits: 'asc' },
    });

    // Find smallest pack that covers the shortfall, or the largest pack
    const matchingPack = packs.find((p) => p.credits >= shortfallCredits) || packs[packs.length - 1];
    if (matchingPack) {
      recommendedPack = {
        id: matchingPack.id,
        name: matchingPack.name,
        credits: matchingPack.credits,
        priceMinor: matchingPack.priceMinor,
        priceFormatted: `₹${(matchingPack.priceMinor / 100).toLocaleString('en-IN')}`,
      };
    }
  }

  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour quote validity

  // 5. Store quote record in database
  const quote = await prisma.quote.create({
    data: {
      workspaceId,
      createdBy: userId,
      quoteType: 'one_time_fetch',
      lineItemsJson: JSON.stringify(lineItems),
      creditsRequired,
      creditsAvailableAtQuote: currentAvailableCredits,
      amountSubtotalMinor: recommendedPack ? recommendedPack.priceMinor : 0,
      taxMinor: recommendedPack ? Math.round(recommendedPack.priceMinor * 0.18) : 0, // 18% GST estimate
      amountTotalMinor: recommendedPack ? Math.round(recommendedPack.priceMinor * 1.18) : 0,
      currency: 'INR',
      priceListVersion: priceList?.version || 'v1.0',
      includeReviews,
      selectedAttributesJson: selectedAttributes ? JSON.stringify(selectedAttributes) : null,
      status: 'approved',
      expiresAt,
    },
  });

  return {
    quoteId: quote.id,
    workspaceId,
    priceListVersion: priceList?.version || 'v1.0',
    totalUniqueTargets: lineItems.length,
    marketplaceBreakdown: {
      amazonCount,
      flipkartCount,
    },
    pincodesCount: uniquePincodes.size,
    creditsRequired,
    currentAvailableCredits,
    shortfallCredits,
    recommendedPack,
    lineItems,
    expiresAt,
  };
}

