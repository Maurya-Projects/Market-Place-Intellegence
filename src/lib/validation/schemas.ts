import { z } from 'zod';

export const uuidSchema = z.string().uuid();

export const emailSchema = z
  .string()
  .trim()
  .email()
  .max(320)
  .transform((v) => v.toLowerCase());

export const loginBodySchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export const signupBodySchema = z.object({
  email: emailSchema,
  password: z.string().min(8).max(128),
  name: z.string().trim().min(1).max(255),
  workspaceName: z.string().trim().min(1).max(255).optional(),
});

export const googleCompleteBodySchema = z.object({
  name: z.string().trim().min(1).max(255),
  workspaceName: z.string().trim().min(1).max(255),
});

export const contactBodySchema = z.object({
  name: z.string().trim().min(1).max(255),
  email: emailSchema,
  phone: z.string().trim().max(32).optional(),
  subject: z.string().trim().max(255).optional(),
  message: z.string().trim().min(1).max(10000),
});

export const createCheckoutBodySchema = z
  .object({
    packId: uuidSchema.optional(),
    planId: uuidSchema.optional(),
    billingDetails: z
      .object({
        name: z.string().trim().min(1).max(255),
        email: emailSchema,
        gstin: z.string().trim().max(32).optional(),
        address: z.string().trim().max(1000).optional(),
      })
      .optional(),
  })
  .refine((v) => Boolean(v.packId || v.planId), {
    message: 'packId or planId is required',
  });

export const simulateSandboxPayBodySchema = z.object({
  orderId: uuidSchema,
});

export const verifyCheckoutBodySchema = z.object({
  internalOrderId: uuidSchema,
  razorpayOrderId: z.string().min(1).max(128),
  razorpayPaymentId: z.string().min(1).max(128),
  razorpaySignature: z.string().min(1).max(512),
});

export const scrapeJobCreateBodySchema = z.object({
  quoteId: uuidSchema,
});

export const quoteTargetSchema = z.object({
  productId: uuidSchema,
  marketplace: z.string().trim().min(1).max(32),
  identifier: z.string().trim().min(1).max(64),
  pincodes: z.array(z.string().trim().regex(/^\d{6}$/)).min(1),
});

export const quoteScrapeBodySchema = z.object({
  targets: z.array(quoteTargetSchema).min(1),
  includeReviews: z.boolean().optional().default(false),
  selectedAttributes: z.record(z.string(), z.boolean()).optional(),
});

export const quoteLineItemSchema = z.object({
  productId: uuidSchema,
  marketplace: z.string().trim().min(1).max(32),
  identifier: z.string().trim().min(1).max(64),
  pincode: z.string().trim().min(1).max(6),
  creditsPerTarget: z.number().int().positive(),
});

export const teamInviteBodySchema = z.object({
  email: emailSchema,
  role: z.enum(['admin', 'editor', 'viewer', 'analyst', 'reviewer']).optional().default('editor'),
});

export const teamMemberPatchBodySchema = z.object({
  role: z.enum(['admin', 'editor', 'viewer', 'analyst', 'reviewer']),
});

export const productCreateBodySchema = z.object({
  marketplace: z.string().trim().min(1).max(32),
  identifier: z.string().trim().min(1).max(64),
  productUrl: z.string().trim().max(2048).optional(),
  title: z.string().trim().max(512).optional(),
  brand: z.string().trim().max(255).optional(),
  sku: z.string().trim().max(128).optional(),
  productType: z.enum(['own', 'competitor']).optional().default('own'),
  targetPriceFloor: z.number().nonnegative().optional(),
  targetPriceCeil: z.number().nonnegative().optional(),
  autoFetch: z.boolean().optional().default(true),
  includeReviews: z.boolean().optional().default(false),
  selectedAttributes: z.unknown().optional(),
});

export const productPatchBodySchema = z
  .object({
    title: z.string().trim().max(512).optional(),
    brand: z.string().trim().max(255).optional(),
    sku: z.string().trim().max(128).optional(),
    targetPriceFloor: z.number().nonnegative().optional(),
    targetPriceCeil: z.number().nonnegative().optional(),
    status: z.enum(['active', 'archived', 'paused']).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'At least one field is required' });

export const bulkImportBodySchema = z.object({
  // CSV row objects are loosely keyed; route still normalizes column aliases.
  rows: z.array(z.record(z.string(), z.any())).min(1),
});

export const competitorMappingBodySchema = z.object({
  ourProductId: uuidSchema,
  competitorProductId: uuidSchema,
  competitorBrand: z.string().trim().max(255).optional(),
});

export const workspaceCreateBodySchema = z.object({
  name: z.string().trim().min(1).max(255),
});

export const workspaceSwitchBodySchema = z.object({
  workspaceId: uuidSchema,
});

export const workspacePatchBodySchema = z.object({
  name: z.string().trim().min(1).max(255),
});

export const pincodeCreateBodySchema = z.object({
  pincode: z.string().trim().regex(/^\d{6}$/),
  label: z.string().trim().max(255).optional(),
  isDefault: z.boolean().optional(),
});

export const exportBodySchema = z.object({
  type: z.enum(['pricing_matrix', 'ledger', 'reviews', 'products']).optional().default('pricing_matrix'),
  format: z.enum(['csv', 'xlsx']).optional().default('csv'),
});

export const scheduleCreateBodySchema = z.object({
  name: z.string().trim().min(1).max(255),
  frequency: z.enum(['6h', 'daily', 'weekly']),
  marketplace: z.enum(['ALL', 'AMAZON_IN', 'FLIPKART']).optional().default('ALL'),
  targetMode: z.enum(['own', 'competitors']).optional().default('competitors'),
  productIds: z.array(uuidSchema).optional(),
  pincodes: z.array(z.string().trim().regex(/^\d{6}$/)).min(1),
  includeReviews: z.boolean().optional().default(false),
  selectedAttributes: z.record(z.string(), z.boolean()).optional(),
  monthlyCreditCap: z.number().int().min(1).max(1000000).optional().default(5000),
  maxCreditsPerRun: z.number().int().min(1).max(100000).optional(),
  scheduledTimes: z
    .array(z.string().trim().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Time must be HH:mm'))
    .max(96)
    .optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
});

export const schedulePatchBodySchema = z
  .object({
    name: z.string().trim().min(1).max(255).optional(),
    frequency: z.enum(['6h', 'daily', 'weekly']).optional(),
    status: z.enum(['active', 'paused']).optional(),
    monthlyCreditCap: z.number().int().min(1).max(1000000).optional(),
    includeReviews: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'At least one field is required' });

export const adminCreditAdjustBodySchema = z.object({
  workspaceId: uuidSchema,
  amount: z.coerce.number().int(),
  reason: z.string().trim().min(1).max(1000),
});

export const adminRatePatchBodySchema = z.object({
  rateId: uuidSchema,
  creditsPerTarget: z.number().int().positive(),
});

export type LoginBody = z.infer<typeof loginBodySchema>;
export type SignupBody = z.infer<typeof signupBodySchema>;
export type ContactBody = z.infer<typeof contactBodySchema>;
export type CreateCheckoutBody = z.infer<typeof createCheckoutBodySchema>;
export type SimulateSandboxPayBody = z.infer<typeof simulateSandboxPayBodySchema>;
export type VerifyCheckoutBody = z.infer<typeof verifyCheckoutBodySchema>;
export type ScrapeJobCreateBody = z.infer<typeof scrapeJobCreateBodySchema>;
export type QuoteScrapeBody = z.infer<typeof quoteScrapeBodySchema>;
export type QuoteLineItem = z.infer<typeof quoteLineItemSchema>;
export type TeamInviteBody = z.infer<typeof teamInviteBodySchema>;
export type ProductCreateBody = z.infer<typeof productCreateBodySchema>;
export type ProductPatchBody = z.infer<typeof productPatchBodySchema>;
