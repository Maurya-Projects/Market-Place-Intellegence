import { prisma } from '../prisma';
import { atomicReserveCredits, atomicSettleAndRelease } from '../billing/wallet';
import { defaultScraperProvider, ScraperTarget } from './adapter';
import { runConcurrentBatch } from './scrapingbee-adapter';
import { evaluateRulesForWorkspace } from '../actions/rules-engine';

export interface CreateJobInput {
  workspaceId: string;
  userId: string;
  quoteId: string;
}

/**
 * Creates and queues a new scrape job from an approved quote.
 * Enforces atomic credit reservation before queueing.
 */
export async function createAndQueueScrapeJob(input: CreateJobInput) {
  const { workspaceId, userId, quoteId } = input;

  const quote = await prisma.quote.findUnique({
    where: { id: quoteId },
  });

  if (!quote || quote.workspaceId !== workspaceId) {
    throw new Error('Quote not found or does not belong to this workspace');
  }

  if (quote.status === 'executed') {
    throw new Error('Quote has already been executed');
  }

  if (new Date() > quote.expiresAt) {
    throw new Error('Quote has expired. Please generate a fresh quote.');
  }

  const lineItems = JSON.parse(quote.lineItemsJson) as Array<{
    productId: string;
    marketplace: string;
    identifier: string;
    pincode: string;
    creditsPerTarget: number;
  }>;

  const totalCredits = quote.creditsRequired;
  const jobId = `job_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const idempotencyKey = `reserve-job-${jobId}`;

  // 1. Atomically reserve credits
  await atomicReserveCredits({
    workspaceId,
    jobId,
    creditsRequired: totalCredits,
    idempotencyKey,
    createdBy: `user:${userId}`,
    description: `Reserved ${totalCredits} credits for scrape job ${jobId}`,
  });

  // 2. Create ScrapeJob record
  const job = await prisma.scrapeJob.create({
    data: {
      id: jobId,
      workspaceId,
      createdBy: userId,
      status: 'queued',
      quoteId,
      reservationId: jobId,
      requestedTargetCount: lineItems.length,
      uniqueTargetCount: lineItems.length,
      creditsEstimated: totalCredits,
      creditsSettled: 0,
      creditsReleased: 0,
      items: {
        create: lineItems.map((item) => ({
          workspaceId,
          productId: item.productId,
          marketplace: item.marketplace,
          identifier: item.identifier,
          pincode: item.pincode,
          creditsEstimated: item.creditsPerTarget,
          status: 'queued',
        })),
      },
    },
    include: {
      items: true,
    },
  });

  // Mark quote as executed
  await prisma.quote.update({
    where: { id: quoteId },
    data: { status: 'executed' },
  });

  // Trigger asynchronous execution in background
  executeScrapeJobAsync(job.id).catch((err) => {
    console.error(`Background job ${job.id} execution error:`, err);
  });

  return job;
}

/**
 * Asynchronously executes the scrape job
 */
export async function executeScrapeJobAsync(jobId: string) {
  // 1. Mark job as running
  const job = await prisma.scrapeJob.update({
    where: { id: jobId },
    data: {
      status: 'running',
      startedAt: new Date(),
    },
    include: {
      items: {
        include: {
          product: true,
        },
      },
    },
  });

  let successCount = 0;
  let failureCount = 0;
  let totalCreditsSettled = 0;

  // Process up to 50 scrape targets concurrently in parallel
  await runConcurrentBatch(job.items, 50, async (item) => {
    const startTime = Date.now();
    try {
      // Update item to running
      await prisma.scrapeJobItem.update({
        where: { id: item.id },
        data: { status: 'running', startedAt: new Date(), attemptCount: 1 },
      });

      const target: ScraperTarget = {
        marketplace: item.marketplace,
        identifier: item.identifier,
        pincode: item.pincode,
      };

      // Call scraper provider
      const scrapeResult = await defaultScraperProvider.fetchProduct(target, { includeReviews: true });
      const durationMs = Date.now() - startTime;

      // 1. Log attempt
      await prisma.providerAttempt.create({
        data: {
          jobItemId: item.id,
          provider: (defaultScraperProvider.providerId || 'builtin').slice(0, 64),
          attemptNumber: 1,
          status: 'SUCCESS',
          httpStatus: 200,
          durationMs,
          providerCostMinor: item.marketplace.includes('AMAZON') ? 15 : 5,
        },
      });

      // 2. Persist price snapshot with safe column limits
      await prisma.priceSnapshot.create({
        data: {
          workspaceId: item.workspaceId,
          productId: item.productId,
          marketplace: item.marketplace.slice(0, 32),
          identifier: item.identifier.slice(0, 64),
          pincode: item.pincode.slice(0, 6),
          sellingPriceMinor: scrapeResult.sellingPriceMinor,
          mrpMinor: scrapeResult.mrpMinor,
          discountPct: scrapeResult.discountPct,
          rating: scrapeResult.rating,
          reviewCount: scrapeResult.reviewCount,
          availabilityStatus: (scrapeResult.availabilityStatus || 'IN_STOCK').slice(0, 32),
          sellerName: scrapeResult.sellerName ? scrapeResult.sellerName.slice(0, 255) : null,
          buyboxStatus: (scrapeResult.buyboxStatus || 'UNKNOWN').slice(0, 32),
          providerId: (scrapeResult.providerId || 'scrapingbee').slice(0, 64),
          jobId: job.id ? job.id.slice(0, 128) : null,
          capturedAt: scrapeResult.capturedAt,
        },
      });

      // 3. Persist reviews if present and product is own product
      if (scrapeResult.reviews && item.product.productType === 'own') {
        for (const rev of scrapeResult.reviews) {
          await prisma.customerReview.upsert({
            where: {
              workspaceId_marketplace_reviewIdentifier: {
                workspaceId: item.workspaceId,
                marketplace: item.marketplace.slice(0, 32),
                reviewIdentifier: rev.reviewIdentifier.slice(0, 128),
              },
            },
            update: {
              rating: rev.rating,
              title: rev.title ? rev.title.slice(0, 512) : null,
              content: rev.content,
              sentimentTag: rev.sentimentTag ? rev.sentimentTag.slice(0, 32) : null,
              scrapedAt: new Date(),
            },
            create: {
              workspaceId: item.workspaceId,
              productId: item.productId,
              marketplace: item.marketplace.slice(0, 32),
              reviewIdentifier: rev.reviewIdentifier.slice(0, 128),
              rating: rev.rating,
              title: rev.title ? rev.title.slice(0, 512) : null,
              content: rev.content,
              sentimentTag: rev.sentimentTag ? rev.sentimentTag.slice(0, 32) : null,
              verifiedPurchase: true,
              reviewDate: new Date(),
            },
          });
        }
      }

      // Mark item succeeded
      await prisma.scrapeJobItem.update({
        where: { id: item.id },
        data: {
          status: 'succeeded',
          creditsSettled: item.creditsEstimated,
          completedAt: new Date(),
        },
      });

      successCount++;
      totalCreditsSettled += item.creditsEstimated;
    } catch (err: any) {
      const durationMs = Date.now() - startTime;
      failureCount++;

      // Log failed attempt
      await prisma.providerAttempt.create({
        data: {
          jobItemId: item.id,
          provider: (defaultScraperProvider.providerId || 'builtin').slice(0, 64),
          attemptNumber: 1,
          status: 'FAILED',
          httpStatus: 500,
          durationMs,
          errorCode: 'FETCH_ERROR',
        },
      });

      // Mark item failed (0 credits settled)
      await prisma.scrapeJobItem.update({
        where: { id: item.id },
        data: {
          status: 'failed',
          errorCode: 'FETCH_FAILED',
          errorMessageSafe: err.message ? String(err.message).slice(0, 512) : 'Scraper failed to retrieve data',
          creditsSettled: 0,
          completedAt: new Date(),
        },
      });
    }
  });

  // 4. Settle billable credits and release unused credits
  const settlementResult = await atomicSettleAndRelease({
    workspaceId: job.workspaceId,
    jobId: job.id,
    actualCreditsToSettle: totalCreditsSettled,
    totalReserved: job.creditsEstimated,
    reason: `Job completed with ${successCount} successful and ${failureCount} failed targets.`,
    actor: 'scraper:worker',
  });

  const finalStatus =
    failureCount === 0 ? 'completed' : successCount > 0 ? 'partial' : 'failed';

  await prisma.scrapeJob.update({
    where: { id: job.id },
    data: {
      status: finalStatus,
      successCount,
      failureCount,
      creditsSettled: totalCreditsSettled,
      creditsReleased: settlementResult.creditsReleased,
      completedAt: new Date(),
    },
  });

  // 5. Trigger rules engine for actionable recommendations
  try {
    await evaluateRulesForWorkspace(job.workspaceId);
  } catch (ruleErr) {
    console.error('Rules evaluation error:', ruleErr);
  }

  return {
    jobId: job.id,
    status: finalStatus,
    successCount,
    failureCount,
    creditsSettled: totalCreditsSettled,
    creditsReleased: settlementResult.creditsReleased,
  };
}
