-- Speed workspace list pages: filter + createdAt/issuedAt order, then LIMIT/OFFSET.
CREATE INDEX IF NOT EXISTS "Product_workspaceId_status_createdAt_idx" ON "Product" ("workspaceId", "status", "createdAt");
CREATE INDEX IF NOT EXISTS "Product_workspaceId_productType_status_idx" ON "Product" ("workspaceId", "productType", "status");
CREATE INDEX IF NOT EXISTS "CompetitorMapping_workspaceId_createdAt_idx" ON "CompetitorMapping" ("workspaceId", "createdAt");
CREATE INDEX IF NOT EXISTS "CompetitorMapping_workspaceId_competitorProductId_status_idx" ON "CompetitorMapping" ("workspaceId", "competitorProductId", "status");
CREATE INDEX IF NOT EXISTS "CustomerReview_workspaceId_reviewDate_idx" ON "CustomerReview" ("workspaceId", "reviewDate");
CREATE INDEX IF NOT EXISTS "CustomerReview_workspaceId_productId_reviewDate_idx" ON "CustomerReview" ("workspaceId", "productId", "reviewDate");
CREATE INDEX IF NOT EXISTS "ScrapeJob_workspaceId_createdAt_idx" ON "ScrapeJob" ("workspaceId", "createdAt");
CREATE INDEX IF NOT EXISTS "ScrapeJob_workspaceId_status_startedAt_idx" ON "ScrapeJob" ("workspaceId", "status", "startedAt");
CREATE INDEX IF NOT EXISTS "Alert_workspaceId_status_createdAt_idx" ON "Alert" ("workspaceId", "status", "createdAt");
CREATE INDEX IF NOT EXISTS "Invoice_workspaceId_issuedAt_idx" ON "Invoice" ("workspaceId", "issuedAt");
