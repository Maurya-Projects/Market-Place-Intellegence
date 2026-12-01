import test from 'node:test';
import assert from 'node:assert/strict';
import { prisma } from '../src/lib/prisma.ts';
import { calculateScrapeQuote } from '../src/lib/quotes/quote-engine.ts';

test('calculateScrapeQuote charges true 2x when includeReviews is true and stores attributes on Quote', async () => {
  const ws = await prisma.workspace.create({
    data: {
      name: `Quote 2x WS ${Date.now()}`,
      slug: `quote-2x-${Date.now()}`,
      ownerUserId: '00000000-0000-0000-0000-000000000001',
      wallet: { create: { availableCredits: 100, reservedCredits: 0 } },
    },
  });

  try {
    const user = await prisma.user.findFirst();
    assert.ok(user);

    const targets = [
      { productId: '00000000-0000-4000-8000-000000000011', marketplace: 'AMAZON_IN', identifier: 'B0DEMO1001', pincodes: ['560001'] },
      { productId: '00000000-0000-4000-8000-000000000012', marketplace: 'FLIPKART', identifier: 'FSNDEMO1001', pincodes: ['560001'] },
    ];

    const coreQuote = await calculateScrapeQuote({
      workspaceId: ws.id,
      userId: user.id,
      targets,
      includeReviews: false,
    });
    assert.equal(coreQuote.creditsRequired, 6); // 5 Amazon + 1 Flipkart

    const reviewQuote = await calculateScrapeQuote({
      workspaceId: ws.id,
      userId: user.id,
      targets,
      includeReviews: true,
      selectedAttributes: { sellingPrice: true, reviews: true, warranty: true },
    });
    assert.equal(reviewQuote.creditsRequired, 12); // 2x: 10 Amazon + 2 Flipkart

    const savedQuote = await prisma.quote.findUnique({ where: { id: reviewQuote.quoteId } });
    assert.ok(savedQuote);
    assert.equal(savedQuote.includeReviews, true);
    assert.ok(savedQuote.selectedAttributesJson?.includes('warranty'));
  } finally {
    await prisma.workspace.delete({ where: { id: ws.id } });
    await prisma.$disconnect();
  }
});
