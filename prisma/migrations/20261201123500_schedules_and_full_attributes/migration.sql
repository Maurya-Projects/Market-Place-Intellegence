-- AlterTable
ALTER TABLE "CustomerReview" ADD COLUMN     "helpfulVotes" INTEGER,
ADD COLUMN     "reviewImagesJson" TEXT,
ADD COLUMN     "reviewerName" VARCHAR(255);

-- AlterTable
ALTER TABLE "PriceSnapshot" ADD COLUMN     "deliveryDetails" VARCHAR(512),
ADD COLUMN     "description" TEXT,
ADD COLUMN     "isPrime" BOOLEAN,
ADD COLUMN     "sellerRating" VARCHAR(128),
ADD COLUMN     "starDistributionJson" TEXT,
ADD COLUMN     "warrantyDetails" VARCHAR(512);

-- AlterTable
ALTER TABLE "Quote" ADD COLUMN     "includeReviews" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "selectedAttributesJson" TEXT;

-- AlterTable
ALTER TABLE "ScrapeJob" ADD COLUMN     "includeReviews" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "selectedAttributesJson" TEXT;

-- CreateTable
CREATE TABLE "ScrapeSchedule" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "createdBy" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "frequency" VARCHAR(32) NOT NULL,
    "marketplace" VARCHAR(32) NOT NULL DEFAULT 'ALL',
    "targetMode" VARCHAR(32) NOT NULL DEFAULT 'competitors',
    "productIdsJson" TEXT,
    "pincodesJson" TEXT NOT NULL,
    "includeReviews" BOOLEAN NOT NULL DEFAULT false,
    "selectedAttributesJson" TEXT,
    "monthlyCreditCap" INTEGER NOT NULL DEFAULT 5000,
    "creditsSpentThisMonth" INTEGER NOT NULL DEFAULT 0,
    "status" VARCHAR(32) NOT NULL DEFAULT 'active',
    "nextRunAt" TIMESTAMP(3) NOT NULL,
    "lastRunAt" TIMESTAMP(3),
    "lastJobId" VARCHAR(128),
    "lastError" VARCHAR(512),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScrapeSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ScrapeSchedule_workspaceId_status_nextRunAt_idx" ON "ScrapeSchedule"("workspaceId", "status", "nextRunAt");

-- AddForeignKey
ALTER TABLE "ScrapeSchedule" ADD CONSTRAINT "ScrapeSchedule_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Enable RLS matching workspace isolation convention
ALTER TABLE "public"."ScrapeSchedule" ENABLE ROW LEVEL SECURITY;
