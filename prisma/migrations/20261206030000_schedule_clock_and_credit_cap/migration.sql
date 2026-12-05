-- Clock windows and a per-run credit cap for marketplace schedules.
ALTER TABLE "ScrapeSchedule" ADD COLUMN "maxCreditsPerRun" INTEGER NOT NULL DEFAULT 100000;
ALTER TABLE "ScrapeSchedule" ADD COLUMN "scheduledTimesJson" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "ScrapeSchedule" ADD COLUMN "timezone" VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata';
