import { prisma } from '../prisma';
import { atomicReserveCredits, atomicSettleAndRelease } from '../billing/wallet';
import { RequestValidator, quoteLineItemSchema, type QuoteLineItem } from '../validation';
import { Saga } from './saga';

export interface CreateScrapeJobCommand {
  workspaceId: string;
  userId: string;
  quoteId: string;
}

/**
 * OOP saga for: reserve credits → persist job → mark quote executed.
 * If job/quote writes fail after reserve, credits are released (compensate).
 */
export class CreateScrapeJobSaga {
  private readonly lineItemValidator = new RequestValidator(quoteLineItemSchema);

  constructor(private readonly command: CreateScrapeJobCommand) {}

  async execute() {
    const { workspaceId, userId, quoteId } = this.command;

    const quote = await prisma.quote.findUnique({ where: { id: quoteId } });
    if (!quote || quote.workspaceId !== workspaceId) {
      throw new Error('Quote not found or does not belong to this workspace');
    }
    if (quote.status === 'executed') {
      throw new Error('Quote has already been executed');
    }
    if (new Date() > quote.expiresAt) {
      throw new Error('Quote has expired. Please generate a fresh quote.');
    }

    let rawItems: unknown;
    try {
      rawItems = JSON.parse(quote.lineItemsJson);
    } catch {
      throw new Error('Quote line items are malformed JSON');
    }
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      throw new Error('Quote has no line items');
    }
    const lineItems: QuoteLineItem[] = rawItems.map((item) => this.lineItemValidator.parse(item));

    const totalCredits = quote.creditsRequired;
    const jobId = `job_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const idempotencyKey = `reserve-job-${jobId}`;

    let createdJobId: string | null = null;

    await new Saga().run(async (saga) => {
      await saga.step(
        'reserve-credits',
        async () => {
          await atomicReserveCredits({
            workspaceId,
            jobId,
            creditsRequired: totalCredits,
            idempotencyKey,
            createdBy: `user:${userId}`,
            description: `Reserved ${totalCredits} credits for scrape job ${jobId}`,
          });
        },
        async () => {
          await atomicSettleAndRelease({
            workspaceId,
            jobId,
            actualCreditsToSettle: 0,
            totalReserved: totalCredits,
            reason: `Saga compensate: released reservation for failed job ${jobId}`,
            actor: 'saga:create-scrape-job',
          });
        }
      );

      await saga.step(
        'create-job-and-execute-quote',
        async () => {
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
              includeReviews: quote.includeReviews,
              selectedAttributesJson: quote.selectedAttributesJson,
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
            include: { items: true },
          });
          createdJobId = job.id;

          await prisma.quote.update({
            where: { id: quoteId },
            data: { status: 'executed' },
          });
        },
        async () => {
          if (createdJobId) {
            await prisma.scrapeJobItem.deleteMany({ where: { jobId: createdJobId } });
            await prisma.scrapeJob.delete({ where: { id: createdJobId } }).catch(() => {});
            createdJobId = null;
          }
          await prisma.quote
            .updateMany({
              where: { id: quoteId, status: 'executed' },
              data: { status: 'approved' },
            })
            .catch(() => {});
        }
      );
    });

    const job = await prisma.scrapeJob.findUnique({
      where: { id: jobId },
      include: { items: true },
    });
    if (!job) {
      throw new Error(`Scrape job ${jobId} missing after saga`);
    }
    return job;
  }
}
