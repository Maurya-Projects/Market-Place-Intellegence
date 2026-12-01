export interface ReviewForThemes {
  rating: number;
  title?: string | null;
  content: string;
  sentimentTag?: string | null;
}

export interface ReviewThemeSummary {
  theme: string;
  mentionCount: number;
  positiveCount: number;
  negativeCount: number;
  neutralCount: number;
  negativeSharePct: number;
  sampleSnippet: string;
}

const THEME_PATTERNS: Array<{ theme: string; pattern: RegExp }> = [
  { theme: 'Heating & Thermal', pattern: /\b(heat|hot|warm|overheat|sweat|breathab|airflow|summer|cool)\w*/i },
  { theme: 'Build & Durability', pattern: /\b(build|material|stitch|tear|torn|broken|defect|quality|sturdy|flimsy|sag|foam|zip)\w*/i },
  { theme: 'Comfort & Ergonomics', pattern: /\b(comfort|firm|soft|pain|back|neck|orthopedic|support|ergonomic|hard)\w*/i },
  { theme: 'Delivery & Packaging', pattern: /\b(deliver|packag|box|delay|late|damaged|arrived|shipping|courier)\w*/i },
  { theme: 'Battery & Connectivity', pattern: /\b(battery|charg|bluetooth|pair|connect|audio|mic|sound|call|power|drain)\w*/i },
  { theme: 'Value for Money', pattern: /\b(price|value|money|worth|overpriced|cheap|budget|cost)\w*/i },
  { theme: 'Size & Fit', pattern: /\b(size|fit|dimension|length|width|thick|thin|tight|small|large)\w*/i },
];

/**
 * Extracts recurring buyer complaint & praise themes deterministically from real ingested reviews.
 */
export function extractReviewThemes(reviews: ReviewForThemes[]): ReviewThemeSummary[] {
  if (!reviews || reviews.length === 0) return [];

  const buckets = new Map<
    string,
    {
      mentionCount: number;
      positiveCount: number;
      negativeCount: number;
      neutralCount: number;
      sampleSnippet: string;
    }
  >();

  for (const rev of reviews) {
    const text = `${rev.title || ''} ${rev.content || ''}`.trim();
    if (!text) continue;

    const sentiment =
      (rev.sentimentTag || '').toUpperCase() ||
      (rev.rating >= 4 ? 'POSITIVE' : rev.rating <= 2 ? 'NEGATIVE' : 'NEUTRAL');

    for (const def of THEME_PATTERNS) {
      if (!def.pattern.test(text)) continue;

      const cur = buckets.get(def.theme) ?? {
        mentionCount: 0,
        positiveCount: 0,
        negativeCount: 0,
        neutralCount: 0,
        sampleSnippet: text.slice(0, 140),
      };

      cur.mentionCount++;
      if (sentiment === 'POSITIVE') cur.positiveCount++;
      else if (sentiment === 'NEGATIVE') cur.negativeCount++;
      else cur.neutralCount++;

      // Prefer surfacing a negative snippet if the theme carries defect mentions
      if (sentiment === 'NEGATIVE' && cur.negativeCount === 1) {
        cur.sampleSnippet = text.slice(0, 140);
      }

      buckets.set(def.theme, cur);
    }
  }

  return Array.from(buckets.entries())
    .map(([theme, s]) => ({
      theme,
      mentionCount: s.mentionCount,
      positiveCount: s.positiveCount,
      negativeCount: s.negativeCount,
      neutralCount: s.neutralCount,
      negativeSharePct: s.mentionCount > 0 ? Math.round((s.negativeCount / s.mentionCount) * 100) : 0,
      sampleSnippet: s.sampleSnippet,
    }))
    .sort((a, b) => {
      if (b.negativeCount !== a.negativeCount) return b.negativeCount - a.negativeCount;
      return b.mentionCount - a.mentionCount;
    });
}
