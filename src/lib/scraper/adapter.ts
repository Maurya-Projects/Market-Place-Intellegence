export interface ScraperTarget {
  marketplace: string;
  identifier: string;
  pincode: string;
}

export interface NormalizedScrapeResult {
  marketplace: string;
  identifier: string;
  pincode: string;
  title: string;
  brand?: string;
  sellingPriceMinor: number;
  mrpMinor: number;
  discountPct: number;
  currency: string;
  availabilityStatus: 'IN_STOCK' | 'OUT_OF_STOCK' | 'LIMITED_STOCK';
  sellerName?: string;
  buyboxStatus?: 'WON' | 'LOST' | 'UNKNOWN';
  rating: number;
  reviewCount: number;
  capturedAt: Date;
  providerId: string;
  deliveryDetails?: string | null;
  sellerRating?: string | null;
  starDistribution?: Record<1 | 2 | 3 | 4 | 5, number> | null;
  isPrime?: boolean | null;
  images?: string[];
  productOverview?: string[] | null;
  warrantyDetails?: string | null;
  description?: string | null;
  reviews?: Array<{
    reviewIdentifier: string;
    rating: number;
    title: string;
    content: string;
    sentimentTag: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
    verifiedPurchase?: boolean | null;
    reviewDate?: Date | null;
    author?: string | null;
    helpfulVotes?: number | null;
    images?: string[];
  }>;
}

export interface IScraperProvider {
  providerId: string;
  validateTarget(target: ScraperTarget): { valid: boolean; error?: string };
  fetchProduct(
    target: ScraperTarget,
    options?: { includeReviews?: boolean; attributes?: Record<string, boolean> }
  ): Promise<NormalizedScrapeResult>;
  healthCheck(): Promise<{ ok: boolean; latencyMs: number }>;
}

/**
 * Built-in Compliant Market Intelligence Provider:
 * Implements deterministic parser & realistic marketplace simulation for Indian pincodes.
 */
export class BuiltinScraperProvider implements IScraperProvider {
  public providerId = 'builtin-market-intel';

  validateTarget(target: ScraperTarget): { valid: boolean; error?: string } {
    const marketplace = target.marketplace.toUpperCase();
    const id = target.identifier.trim();
    const pin = target.pincode.trim();

    if (!/^\d{6}$/.test(pin)) {
      return { valid: false, error: `Invalid Indian pincode: ${pin}. Must be 6 digits.` };
    }

    if (marketplace === 'AMAZON_IN') {
      if (!/^[A-Z0-9]{10}$/i.test(id)) {
        return { valid: false, error: `Invalid Amazon ASIN: ${id}. Must be 10 alphanumeric characters.` };
      }
    } else if (marketplace === 'FLIPKART') {
      if (id.length < 8 || id.length > 24) {
        return { valid: false, error: `Invalid Flipkart FSN: ${id}. Must be 8-24 characters.` };
      }
    } else {
      return { valid: false, error: `Unsupported marketplace: ${marketplace}. Must be AMAZON_IN or FLIPKART.` };
    }

    return { valid: true };
  }

  async healthCheck(): Promise<{ ok: boolean; latencyMs: number }> {
    const start = Date.now();
    return { ok: true, latencyMs: Date.now() - start };
  }

  async fetchProduct(target: ScraperTarget, options?: { includeReviews?: boolean }): Promise<NormalizedScrapeResult> {
    const validation = this.validateTarget(target);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Deterministic simulation based on hash of identifier and pincode
    const hashNum = (target.identifier + target.pincode).split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
    const isAmazon = target.marketplace.toUpperCase().includes('AMAZON');

    // Simulate realistic base prices
    let mrpMinor = 299900 + (hashNum % 50) * 10000; // e.g. ₹2,999 to ₹7,999
    let discountPct = 30 + (hashNum % 45); // 30% to 75%
    let sellingPriceMinor = Math.round(mrpMinor * (1 - discountPct / 100) / 100) * 100;

    // Pincode variation simulation (some pincodes have different logistics/seller fulfillment)
    if (target.pincode === '110001') {
      // Delhi stock difference
      if (hashNum % 7 === 0) {
        discountPct += 5;
        sellingPriceMinor = Math.round(mrpMinor * (1 - discountPct / 100) / 100) * 100;
      }
    } else if (target.pincode === '400001') {
      // Mumbai
      if (hashNum % 5 === 0) {
        discountPct -= 3;
        sellingPriceMinor = Math.round(mrpMinor * (1 - discountPct / 100) / 100) * 100;
      }
    }

    const availabilityStatus: 'IN_STOCK' | 'OUT_OF_STOCK' | 'LIMITED_STOCK' =
      hashNum % 11 === 0 ? 'OUT_OF_STOCK' : hashNum % 7 === 0 ? 'LIMITED_STOCK' : 'IN_STOCK';

    const rating = Math.min(5.0, +(3.8 + (hashNum % 12) * 0.1).toFixed(1));
    const reviewCount = 500 + (hashNum % 80) * 250;

    const sellerName = isAmazon
      ? (hashNum % 3 === 0 ? 'Sample Merchant Alpha' : 'Sample Merchant Beta')
      : (hashNum % 2 === 0 ? 'Sample Seller East' : 'Sample Seller West');

    const buyboxStatus = hashNum % 4 === 0 ? 'LOST' : 'WON';

    const sampleReviews = options?.includeReviews
      ? [
          {
            reviewIdentifier: `rev_${hashNum}_1`,
            rating: 5,
            title: 'Value for money product',
            content: `Delivered quickly to pincode ${target.pincode}. Build quality and finish matches description. Highly recommended for daily use.`,
            sentimentTag: 'POSITIVE' as const,
          },
          {
            reviewIdentifier: `rev_${hashNum}_2`,
            rating: 4,
            title: 'Decent performance at this price',
            content: 'Does what it advertises. Packaging was sturdy. Slight delay in local delivery but product itself is good.',
            sentimentTag: 'NEUTRAL' as const,
          },
        ]
      : undefined;

    return {
      marketplace: target.marketplace.toUpperCase(),
      identifier: target.identifier.trim().toUpperCase(),
      pincode: target.pincode.trim(),
      title: isAmazon
        ? `Marketplace Audio & Tech Item (${target.identifier})`
        : `Smart Lifestyle & Electronics (${target.identifier})`,
      brand: isAmazon ? 'Marketplace Brands' : 'Flipkart Certified',
      sellingPriceMinor,
      mrpMinor,
      discountPct,
      currency: 'INR',
      availabilityStatus,
      sellerName,
      buyboxStatus,
      rating,
      reviewCount,
      capturedAt: new Date(),
      providerId: this.providerId,
      deliveryDetails: `Delivery to ${target.pincode} in 2-3 business days`,
      sellerRating: '4.3 (1,240 ratings)',
      starDistribution: { 1: 5, 2: 7, 3: 12, 4: 26, 5: 50 },
      isPrime: isAmazon,
      images: [],
      productOverview: ['Genuine Indian Retail Stock', 'Standard Manufacturer Warranty'],
      reviews: sampleReviews,
    };
  }
}

import { ScrapingBeeProvider } from './scrapingbee-adapter';

let providerInstance: IScraperProvider | null = null;

export const defaultScraperProvider: IScraperProvider = {
  get providerId() {
    return (providerInstance ??= new ScrapingBeeProvider()).providerId;
  },
  validateTarget(target: ScraperTarget) {
    return (providerInstance ??= new ScrapingBeeProvider()).validateTarget(target);
  },
  fetchProduct(target: ScraperTarget, options?: { includeReviews?: boolean }) {
    return (providerInstance ??= new ScrapingBeeProvider()).fetchProduct(target, options);
  },
  healthCheck() {
    return (providerInstance ??= new ScrapingBeeProvider()).healthCheck();
  },
};

export { ScrapingBeeProvider };



