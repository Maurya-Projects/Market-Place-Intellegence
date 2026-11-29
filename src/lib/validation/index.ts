export {
  RequestValidator,
  ValidationError,
  parseJsonBody,
  validationErrorResponse,
} from './request-validator';

export * from './schemas';

import { RequestValidator } from './request-validator';
import {
  loginBodySchema,
  signupBodySchema,
  contactBodySchema,
  createCheckoutBodySchema,
  simulateSandboxPayBodySchema,
  verifyCheckoutBodySchema,
  scrapeJobCreateBodySchema,
  quoteScrapeBodySchema,
  teamInviteBodySchema,
  teamMemberPatchBodySchema,
  productCreateBodySchema,
  productPatchBodySchema,
  bulkImportBodySchema,
  competitorMappingBodySchema,
  workspaceCreateBodySchema,
  workspaceSwitchBodySchema,
  workspacePatchBodySchema,
  pincodeCreateBodySchema,
  exportBodySchema,
  adminCreditAdjustBodySchema,
  adminRatePatchBodySchema,
  quoteLineItemSchema,
} from './schemas';

/** Named OOP validators — one per API body shape. */
export const Validators = {
  login: new RequestValidator(loginBodySchema),
  signup: new RequestValidator(signupBodySchema),
  contact: new RequestValidator(contactBodySchema),
  createCheckout: new RequestValidator(createCheckoutBodySchema),
  simulateSandboxPay: new RequestValidator(simulateSandboxPayBodySchema),
  verifyCheckout: new RequestValidator(verifyCheckoutBodySchema),
  scrapeJobCreate: new RequestValidator(scrapeJobCreateBodySchema),
  quoteScrape: new RequestValidator(quoteScrapeBodySchema),
  quoteLineItem: new RequestValidator(quoteLineItemSchema),
  teamInvite: new RequestValidator(teamInviteBodySchema),
  teamMemberPatch: new RequestValidator(teamMemberPatchBodySchema),
  productCreate: new RequestValidator(productCreateBodySchema),
  productPatch: new RequestValidator(productPatchBodySchema),
  bulkImport: new RequestValidator(bulkImportBodySchema),
  competitorMapping: new RequestValidator(competitorMappingBodySchema),
  workspaceCreate: new RequestValidator(workspaceCreateBodySchema),
  workspaceSwitch: new RequestValidator(workspaceSwitchBodySchema),
  workspacePatch: new RequestValidator(workspacePatchBodySchema),
  pincodeCreate: new RequestValidator(pincodeCreateBodySchema),
  export: new RequestValidator(exportBodySchema),
  adminCreditAdjust: new RequestValidator(adminCreditAdjustBodySchema),
  adminRatePatch: new RequestValidator(adminRatePatchBodySchema),
} as const;
