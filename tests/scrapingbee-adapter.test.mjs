import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseAmazonResponse,
  parseFlipkartHtml,
  runConcurrentBatch,
  ScrapingBeeProvider,
  buildScrapingBeeRequestUrl,
} from '../src/lib/scraper/scrapingbee-adapter.ts';

test('ScrapingBee Amazon parser parses structured JSON response correctly', () => {
  const mockAmazonJson = JSON.stringify({
    title: 'Boat Rockerz 450 Bluetooth On Ear Headphones with Mic',
    price: 1499,
    price_strikethrough: 3990,
    discount_percentage: 62,
    stock: 'In stock',
    brand: 'boAt',
    buybox: [{ seller_name: 'Appario Retail Private Ltd' }],
    rating: 4.2,
    reviews_count: 148200,
    is_prime: true,
    delivery: [{ type: 'FREE delivery', date: { by: 'Tomorrow, 2 PM' } }],
    rating_stars_distribution: [
      { stars: 5, percentage: 58 },
      { stars: 4, percentage: 22 },
      { stars: 3, percentage: 10 },
      { stars: 2, percentage: 4 },
      { stars: 1, percentage: 6 },
    ],
    product_overview: ['Up to 15 Hours Playback', '40mm Dynamic Drivers'],
  });

  const parsed = parseAmazonResponse(mockAmazonJson);
  assert.ok(parsed);
  assert.equal(parsed.title, 'Boat Rockerz 450 Bluetooth On Ear Headphones with Mic');
  assert.equal(parsed.sellingPrice, 1499);
  assert.equal(parsed.mrp, 3990);
  assert.equal(parsed.discountPct, 62);
  assert.equal(parsed.availability, 'In stock');
  assert.equal(parsed.seller, 'Appario Retail Private Ltd');
  assert.equal(parsed.isBuyBox, true);
  assert.equal(parsed.isPrime, true);
  assert.equal(parsed.rating, 4.2);
  assert.equal(parsed.reviewCount, 148200);
  assert.equal(parsed.deliveryDetails, 'FREE delivery Tomorrow, 2 PM');
  assert.deepEqual(parsed.starDistribution, { 1: 6, 2: 4, 3: 10, 4: 22, 5: 58 });
  assert.equal(parsed.productOverview?.length, 2);
});

test('ScrapingBee Flipkart parser parses JSON-LD and HTML fallback', () => {
  const mockFlipkartHtml = `
    <html>
      <head>
        <script type="application/ld+json">
          {
            "@type": "Product",
            "description": "Buy Noise ColorFit Pulse 2 for Rs.1499 online",
            "offers": { "price": 1499 },
            "aggregateRating": { "ratingValue": 4.1, "reviewCount": 85000 }
          }
        </script>
      </head>
      <body>
        <h1>Noise ColorFit Pulse 2 Smartwatch</h1>
        <span class="brand">Noise</span>
        <div>Seller: OmniTech Retail • 4.3 ★</div>
        <div>Delivery by Tomorrow</div>
      </body>
    </html>
  `;

  const parsed = parseFlipkartHtml(mockFlipkartHtml);
  assert.ok(parsed);
  assert.equal(parsed.title, 'Noise ColorFit Pulse 2 Smartwatch');
  assert.equal(parsed.brand, 'Noise');
  assert.equal(parsed.sellingPrice, 1499);
  assert.equal(parsed.mrp, 1499);
  assert.equal(parsed.rating, 4.1);
  assert.equal(parsed.reviewCount, 85000);
  assert.equal(parsed.seller, 'OmniTech Retail');
  assert.equal(parsed.deliveryDetails, 'Delivery by Tomorrow');
});

test('runConcurrentBatch executes up to 50 items concurrently with correct results order', async () => {
  const items = Array.from({ length: 25 }, (_, i) => i + 1);
  let activeConcurrency = 0;
  let maxObservedConcurrency = 0;

  const results = await runConcurrentBatch(items, 10, async (num) => {
    activeConcurrency++;
    if (activeConcurrency > maxObservedConcurrency) {
      maxObservedConcurrency = activeConcurrency;
    }
    await new Promise((r) => setTimeout(r, 10));
    activeConcurrency--;
    return num * 2;
  });

  assert.equal(results.length, 25);
  assert.equal(results[0], 2);
  assert.equal(results[24], 50);
  assert.ok(maxObservedConcurrency <= 10);
  assert.ok(maxObservedConcurrency > 1);
});

test('ScrapingBee Amazon parser parses customer reviews, warranty, and description correctly', () => {
  const mockAmazonJson = JSON.stringify({
    title: 'Apple iPhone 13 (128GB) - Starlight',
    price: 44999,
    price_strikethrough: 59900,
    discount_percentage: 25,
    bullet_points: [
      '15 cm Super Retina XDR display',
      'Cinematic mode adds shallow depth of field',
      'A15 Bionic chip for lightning-fast performance',
    ],
    product_details: {
      warranty_description: 'Apple One (1) Year Limited Warranty',
    },
    reviews: [
      {
        id: 'R25RI7WJZ1H24O',
        author: 'Ayan Ghosh',
        rating: 5,
        title: 'It is a premium beast',
        content: 'Camera and battery backup is great.',
        is_verified: true,
        timestamp: 'Reviewed in India on 5 November 2024',
      },
      {
        id: 'R1A2B3C4D5E6F7',
        author: 'Ravi Kumar',
        rating: 3,
        title: 'Average battery in summer',
        content: 'Gets warm during intensive tasks.',
        is_verified: true,
        timestamp: 'Reviewed in India on 12 October 2024',
      },
    ],
  });

  const parsed = parseAmazonResponse(mockAmazonJson);
  assert.ok(parsed);
  assert.equal(parsed.title, 'Apple iPhone 13 (128GB) - Starlight');
  assert.equal(parsed.warrantyDetails, 'Apple One (1) Year Limited Warranty');
  assert.ok(parsed.description?.includes('Super Retina XDR display'));
  assert.equal(parsed.reviews?.length, 2);
  assert.equal(parsed.reviews[0].reviewIdentifier, 'R25RI7WJZ1H24O');
  assert.equal(parsed.reviews[0].rating, 5);
  assert.equal(parsed.reviews[0].sentimentTag, 'POSITIVE');
  assert.equal(parsed.reviews[1].rating, 3);
  assert.equal(parsed.reviews[1].sentimentTag, 'NEUTRAL');
});

test('ScrapingBeeProvider throws explicit error when SCRAPINGBEE_API_KEY is missing (no simulator fallback)', async () => {
  const prevKey = process.env.SCRAPINGBEE_API_KEY;
  try {
    process.env.SCRAPINGBEE_API_KEY = '';
    const provider = new ScrapingBeeProvider();
    await assert.rejects(
      () => provider.fetchProduct({ marketplace: 'AMAZON_IN', identifier: 'B0DEMO1001', pincode: '560001' }),
      /SCRAPINGBEE_API_KEY is not configured/i
    );
  } finally {
    if (prevKey !== undefined) process.env.SCRAPINGBEE_API_KEY = prevKey;
    else delete process.env.SCRAPINGBEE_API_KEY;
  }
});

test('ScrapingBee Flipkart request URL includes country_code=in', () => {
  const url = buildScrapingBeeRequestUrl(
    'test_key',
    { marketplace: 'FLIPKART', identifier: 'FSNDEMO123456789', pincode: '560001' }
  );
  assert.match(url, /country_code=in/);
  assert.match(url, /flipkart\.com/);
});

test('parseAmazonResponse preserves author, helpfulVotes, review images, and does not fabricate missing reviews', () => {
  const withReviews = parseAmazonResponse(
    JSON.stringify({
      title: 'Demo Item',
      price: 1299,
      reviews: [
        {
          id: 'R_REAL_1',
          author: 'Sample Buyer',
          rating: 5,
          title: 'Great build',
          content: 'Works as described.',
          helpful_count: 14,
          images: ['https://example.com/rev1.jpg'],
        },
      ],
    })
  );
  assert.equal(withReviews?.reviews?.[0]?.author, 'Sample Buyer');
  assert.equal(withReviews?.reviews?.[0]?.helpfulVotes, 14);
  assert.deepEqual(withReviews?.reviews?.[0]?.images, ['https://example.com/rev1.jpg']);

  const withoutReviews = parseAmazonResponse(JSON.stringify({ title: 'Demo Item', price: 1299, reviews: [] }));
  assert.equal(withoutReviews?.reviews, undefined);
});
