import { lookupKnownCompetitorBrand } from './known-competitor-brands';

/** Cron bucket used by vesta MarketplaceIntelligenceSyncCronJob (every 15 minutes). */
export const MARKETPLACE_SYNC_BUCKET_MINUTES = 15;

export const MARKETPLACE_SETTINGS_LIMITS = {
  maxCreditsPerRun: 100_000,
  pincodes: 50,
  scheduledTimes: 96,
  scrapeConcurrency: 50,
  syncFrequencyHours: 168,
} as const;

export const STALE_SYNC_RUN_MS = 2 * 60 * 60 * 1000;

/** HH:mm, 00:00–23:59. */
export const SCHEDULED_TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Indian PIN: six digits, first digit 1–9. */
export const INDIAN_PINCODE_PATTERN = /^[1-9]\d{5}$/;

const LISTING_PATTERN = {
  AMAZON_IN: /^[A-Z0-9]{10}$/,
  FLIPKART: /^[A-Z0-9]{16}$/,
} as const;

const TITLE_BRAND_RULES: Array<{ pattern: RegExp; brand: string }> = [
  { pattern: /wakefit/, brand: 'Wakefit' },
  { pattern: /duroflex/, brand: 'Duroflex' },
  { pattern: /sleepwell/, brand: 'Sleepwell' },
  { pattern: /wakeup|wake up/, brand: 'Wakeup India' },
  { pattern: /sleepyhead/, brand: 'Sleepyhead' },
  { pattern: /the sleep company|sleep company/, brand: 'The Sleep Company' },
  { pattern: /flo/, brand: 'Flo' },
  { pattern: /kurl-on|kurlon/, brand: 'Kurl-On' },
  { pattern: /centuary/, brand: 'Centuary' },
  { pattern: /emma/, brand: 'Emma' },
  { pattern: /springtek/, brand: 'Springtek' },
  { pattern: /springwel/, brand: 'Springwel' },
  { pattern: /livpure/, brand: 'Livpure Smart' },
  { pattern: /peps/, brand: 'Peps' },
  { pattern: /sunday/, brand: 'Sunday' },
  { pattern: /sleepycat/, brand: 'SleepyCat' },
];

export type PriceAlertStatus = 'undercut' | 'lowest' | 'matched' | 'unavailable';

export type SyncSkipReason =
  | 'alreadyRunning'
  | 'disabled'
  | 'noPincodes'
  | 'notDue'
  | 'settingsMissing';

export function normalizeListingIdentifier(identifier: string): string {
  return identifier.trim().toUpperCase();
}

export function listingChannel(marketplace: string): 'AMAZON_IN' | 'FLIPKART' | null {
  const upper = marketplace.toUpperCase();
  if (upper.includes('AMAZON')) return 'AMAZON_IN';
  if (upper.includes('FLIPKART')) return 'FLIPKART';
  return null;
}

export function isValidListingIdentifier(marketplace: string, identifier: string): boolean {
  const channel = listingChannel(marketplace);
  if (channel === null) return false;
  return LISTING_PATTERN[channel].test(normalizeListingIdentifier(identifier));
}

export function marketplaceListingUrl(marketplace: string, identifier: string): string {
  const id = encodeURIComponent(normalizeListingIdentifier(identifier));
  if (listingChannel(marketplace) === 'AMAZON_IN') {
    return `https://www.amazon.in/dp/${id}`;
  }
  return `https://www.flipkart.com/p/p/p?pid=${id}`;
}

/**
 * With scheduled times, a run is due once per matching 15 minute window and
 * syncFrequencyHours is ignored. Without scheduled times, a run is due when
 * syncFrequencyHours has passed since the last start, minus one window so
 * cron jitter does not push a run to the next day.
 */
export function isMarketplaceSyncDue(input: {
  lastStartedAt: string | null;
  now: string;
  scheduledTimes: string[];
  syncFrequencyHours: number;
  timezone: string;
}): boolean {
  const nowMs = Date.parse(input.now);
  const lastStartedMs = input.lastStartedAt === null ? null : Date.parse(input.lastStartedAt);
  const minuteMs = 60 * 1000;

  if (input.scheduledTimes.length === 0) {
    if (lastStartedMs === null) return true;
    const requiredGapMs =
      input.syncFrequencyHours * 60 * minuteMs - MARKETPLACE_SYNC_BUCKET_MINUTES * minuteMs;
    return nowMs - lastStartedMs >= requiredGapMs;
  }

  const nowMinutes = minutesOfDay(input.now, input.timezone);
  const minutesIntoBucket = nowMinutes % MARKETPLACE_SYNC_BUCKET_MINUTES;
  const bucketStartMinutes = nowMinutes - minutesIntoBucket;
  const inBucket = input.scheduledTimes.some((scheduledTime) => {
    const slotMinutes = parseScheduledTime(scheduledTime);
    if (slotMinutes === null) return false;
    return slotMinutes >= bucketStartMinutes && slotMinutes < bucketStartMinutes + MARKETPLACE_SYNC_BUCKET_MINUTES;
  });
  if (!inBucket) return false;
  if (lastStartedMs === null) return true;
  const currentMinuteStartMs = Math.floor(nowMs / minuteMs) * minuteMs;
  const bucketStartMs = currentMinuteStartMs - minutesIntoBucket * minuteMs;
  return lastStartedMs < bucketStartMs;
}

export function isStaleRunningSync(startedAt: string, now: string): boolean {
  return Date.parse(now) - Date.parse(startedAt) >= STALE_SYNC_RUN_MS;
}

export type SyncWorkItem = {
  listingIdentifier: string;
  role: 'ours' | 'competitor';
  mappingKey: string;
  pincode: string;
};

/**
 * Each active mapping is scraped for every pincode: the competitor listing,
 * and our listing once per marketplace + our id + pincode.
 */
export function expandSyncWorkItems(
  mappings: Array<{
    marketplace: string;
    ourIdentifier: string;
    competitorIdentifier: string;
  }>,
  pincodes: string[]
): SyncWorkItem[] {
  const items: SyncWorkItem[] = [];
  const queuedOurs = new Set<string>();
  for (const mapping of mappings) {
    const mappingKey = `${mapping.marketplace}__${mapping.competitorIdentifier}`;
    for (const pincode of pincodes) {
      items.push({
        listingIdentifier: normalizeListingIdentifier(mapping.competitorIdentifier),
        role: 'competitor',
        mappingKey,
        pincode,
      });
      const ourKey = `${mapping.marketplace}_${normalizeListingIdentifier(mapping.ourIdentifier)}_${pincode}`;
      if (!queuedOurs.has(ourKey)) {
        queuedOurs.add(ourKey);
        items.push({
          listingIdentifier: normalizeListingIdentifier(mapping.ourIdentifier),
          role: 'ours',
          mappingKey,
          pincode,
        });
      }
    }
  }
  return items;
}

export function syncRunStatus(input: {
  stoppedEarly: boolean;
  errorCount: number;
  threw: boolean;
}): 'succeeded' | 'partial' | 'failed' {
  if (input.threw) return 'failed';
  if (input.stoppedEarly || input.errorCount > 0) return 'partial';
  return 'succeeded';
}

export function shouldStopForCreditCap(creditsUsed: number, maxCreditsPerRun: number): boolean {
  return creditsUsed >= maxCreditsPerRun;
}

export function frequencyHours(frequency: string): number {
  if (frequency === '6h') return 6;
  if (frequency === 'weekly') return 168;
  return 24;
}

export type ScheduleRunDecision =
  | { run: true }
  | { run: false; reason: 'disabled' | 'notDue' | 'noPincodes' };

/** Manual runs ignore the clock and the enabled switch. Empty pincodes block both. */
export function decideScheduleRun(input: {
  respectSchedule: boolean;
  isEnabled: boolean;
  pincodes: string[];
  scheduledTimes: string[];
  timezone: string;
  lastStartedAt: string | null;
  now: string;
  nextRunAt: string;
  frequency: string;
}): ScheduleRunDecision {
  if (input.pincodes.length === 0) return { run: false, reason: 'noPincodes' };
  if (!input.respectSchedule) return { run: true };
  if (!input.isEnabled) return { run: false, reason: 'disabled' };
  if (input.scheduledTimes.length > 0) {
    const due = isMarketplaceSyncDue({
      lastStartedAt: input.lastStartedAt,
      now: input.now,
      scheduledTimes: input.scheduledTimes,
      syncFrequencyHours: frequencyHours(input.frequency),
      timezone: input.timezone,
    });
    return due ? { run: true } : { run: false, reason: 'notDue' };
  }
  if (Date.parse(input.now) >= Date.parse(input.nextRunAt)) return { run: true };
  return { run: false, reason: 'notDue' };
}

/** Include items until credits used reach the cap, then stop before the next one. */
export function trimWorkToCreditCap<T extends { credits: number }>(
  items: T[],
  maxCredits: number
): { kept: T[]; stoppedEarly: boolean } {
  const kept: T[] = [];
  let used = 0;
  for (const item of items) {
    if (shouldStopForCreditCap(used, maxCredits)) break;
    kept.push(item);
    used += item.credits;
  }
  return { kept, stoppedEarly: kept.length < items.length };
}

export function isListingIdentifierLabel(
  value: string,
  mapping: { competitorIdentifier: string; ourIdentifier: string; skuId: string }
): boolean {
  const normalized = value.trim();
  if (normalized.length === 0) return true;
  if (
    normalized === mapping.competitorIdentifier ||
    normalized === mapping.ourIdentifier ||
    normalized === mapping.skuId
  ) {
    return true;
  }
  return /^B0[A-Z0-9]{8}$/i.test(normalized);
}

export function resolveCompetitorBrand(input: {
  mappedBrand?: string | null;
  scrapedBrand?: string | null;
  scrapedTitle?: string | null;
  ourBrand?: string | null;
  skuId?: string | null;
  competitorIdentifier: string;
  ourIdentifier?: string | null;
}): string {
  const direct = input.mappedBrand?.trim();
  if (direct) return direct;

  const scraped = input.scrapedBrand?.trim();
  const ourBrand = input.ourBrand?.trim().toLowerCase();
  if (scraped && (!ourBrand || scraped.toLowerCase() !== ourBrand)) {
    return scraped;
  }

  const known = lookupKnownCompetitorBrand(input.competitorIdentifier);
  if (known) return known;

  const combined = `${input.scrapedTitle ?? ''} ${input.skuId ?? ''}`.toLowerCase();
  for (const rule of TITLE_BRAND_RULES) {
    if (rule.pattern.test(combined)) return rule.brand;
  }

  const title = input.scrapedTitle?.trim();
  if (title) {
    const first = title.split(/\s+/)[0];
    if (first && first.length >= 3 && (!ourBrand || first.toLowerCase() !== ourBrand)) {
      return first;
    }
  }

  return input.competitorIdentifier;
}

export function classifyPriceAlert(input: {
  ourPrice: number | null;
  competitorPrices: Array<number | null>;
}): PriceAlertStatus {
  if (input.ourPrice === null) return 'unavailable';
  const priced = input.competitorPrices.filter((price): price is number => price !== null);
  if (priced.some((price) => price < input.ourPrice!)) return 'undercut';
  if (priced.length === 0) return 'unavailable';
  if (priced.some((price) => price === input.ourPrice)) return 'matched';
  return 'lowest';
}

/** Competitor price minus our price. Negative means the competitor is cheaper. */
export function priceDelta(competitorPrice: number | null, ourPrice: number | null): number | null {
  if (competitorPrice === null || ourPrice === null) return null;
  return competitorPrice - ourPrice;
}

/** Share of 1-star + 2-star reviews. Either star alone is used when the other is missing. */
export function criticalReviewPct(star1: number | null, star2: number | null): number | null {
  if (star1 !== null && star2 !== null) return star1 + star2;
  if (star1 !== null) return star1;
  if (star2 !== null) return star2;
  return null;
}

export function averagePrice(prices: number[]): number | null {
  if (prices.length === 0) return null;
  const sum = prices.reduce((acc, price) => acc + price, 0);
  return Math.round(sum / prices.length);
}

/**
 * One point per calendar day in [startDate, endDate], capped at 365 days.
 * The first snapshot of that day for each side wins.
 */
export function buildDailySeries(input: {
  startDate: string;
  endDate: string;
  ourIdentifier: string;
  competitorIdentifier: string;
  snapshots: Array<{
    listingIdentifier: string;
    fetchedOn: string;
    sellingPrice: number | null;
    mrp: number | null;
    rating: number | null;
    reviewCount: number | null;
  }>;
}): Array<{
  date: string;
  ourPrice: number | null;
  competitorPrice: number | null;
  mrp: number | null;
  delta: number | null;
  ourRating: number | null;
  competitorRating: number | null;
  ourReviews: number | null;
  competitorReviews: number | null;
}> {
  if (input.startDate.trim() === '' || input.endDate.trim() === '' || input.startDate > input.endDate) {
    return [];
  }

  const byDate = new Map<
    string,
    {
      ourPrice?: number;
      competitorPrice?: number;
      mrp?: number;
      ourRating?: number;
      competitorRating?: number;
      ourReviews?: number;
      competitorReviews?: number;
    }
  >();

  for (const snapshot of input.snapshots) {
    const entry = byDate.get(snapshot.fetchedOn) ?? {};
    if (snapshot.listingIdentifier === input.ourIdentifier) {
      if (snapshot.sellingPrice !== null && entry.ourPrice === undefined) entry.ourPrice = snapshot.sellingPrice;
      if (snapshot.rating !== null && entry.ourRating === undefined) entry.ourRating = snapshot.rating;
      if (snapshot.reviewCount !== null && entry.ourReviews === undefined) entry.ourReviews = snapshot.reviewCount;
    } else if (snapshot.listingIdentifier === input.competitorIdentifier) {
      if (snapshot.sellingPrice !== null && entry.competitorPrice === undefined) {
        entry.competitorPrice = snapshot.sellingPrice;
      }
      if (snapshot.mrp !== null && entry.mrp === undefined) entry.mrp = snapshot.mrp;
      if (snapshot.rating !== null && entry.competitorRating === undefined) entry.competitorRating = snapshot.rating;
      if (snapshot.reviewCount !== null && entry.competitorReviews === undefined) {
        entry.competitorReviews = snapshot.reviewCount;
      }
    }
    byDate.set(snapshot.fetchedOn, entry);
  }

  const hasAny = [...byDate.values()].some(
    (value) =>
      value.ourPrice !== undefined ||
      value.competitorPrice !== undefined ||
      value.ourRating !== undefined ||
      value.competitorRating !== undefined ||
      value.ourReviews !== undefined ||
      value.competitorReviews !== undefined
  );
  if (!hasAny) return [];

  const start = new Date(`${input.startDate}T00:00:00Z`);
  const end = new Date(`${input.endDate}T00:00:00Z`);
  const diffDays = Math.min(365, Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000)));
  const result = [];
  for (let i = 0; i <= diffDays; i++) {
    const date = new Date(start.getTime() + i * 86_400_000).toISOString().slice(0, 10);
    if (date > input.endDate) break;
    const value = byDate.get(date);
    const ourPrice = value?.ourPrice ?? null;
    const competitorPrice = value?.competitorPrice ?? null;
    result.push({
      date,
      ourPrice,
      competitorPrice,
      mrp: value?.mrp ?? null,
      delta: priceDelta(competitorPrice, ourPrice),
      ourRating: value?.ourRating ?? null,
      competitorRating: value?.competitorRating ?? null,
      ourReviews: value?.ourReviews ?? null,
      competitorReviews: value?.competitorReviews ?? null,
    });
  }
  return result;
}

function minutesOfDay(isoDateTime: string, timezone: string): number {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    hourCycle: 'h23',
    minute: '2-digit',
    timeZone: timezone,
  });
  const parts = formatter.formatToParts(new Date(isoDateTime));
  const hourPart = parts.find((part) => part.type === 'hour');
  const minutePart = parts.find((part) => part.type === 'minute');
  if (!hourPart || !minutePart) {
    throw new Error(`Could not read the clock in timezone ${timezone}`);
  }
  let hour = Number(hourPart.value);
  if (hour === 24) hour = 0;
  return hour * 60 + Number(minutePart.value);
}

function parseScheduledTime(scheduledTime: string): number | null {
  const match = SCHEDULED_TIME_PATTERN.exec(scheduledTime);
  if (match === null) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}
