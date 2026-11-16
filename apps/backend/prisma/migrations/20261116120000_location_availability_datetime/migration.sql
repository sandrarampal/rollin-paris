-- Replace (date, startTime, endTime) by absolute instants (startsAt, endsAt),
-- consistent with sessions.startsAt/endsAt.
-- Existing rows are converted: the old "HH:MM" strings were Paris wall-clock
-- times; a slot whose end is not after its start is assumed to end the next day.

-- AlterTable: add the new columns as nullable to backfill them
ALTER TABLE "location_availabilities"
ADD COLUMN "startsAt" TIMESTAMP(3),
ADD COLUMN "endsAt" TIMESTAMP(3);

-- Backfill (TIMESTAMP(3) columns hold UTC, like every Prisma DateTime)
UPDATE "location_availabilities"
SET
  "startsAt" = (("date" + "startTime"::time) AT TIME ZONE 'Europe/Paris') AT TIME ZONE 'UTC',
  "endsAt" = ((
    "date"
    + CASE WHEN "endTime"::time <= "startTime"::time THEN 1 ELSE 0 END
    + "endTime"::time
  ) AT TIME ZONE 'Europe/Paris') AT TIME ZONE 'UTC';

-- AlterTable: make them required and drop the old columns
ALTER TABLE "location_availabilities"
ALTER COLUMN "startsAt" SET NOT NULL,
ALTER COLUMN "endsAt" SET NOT NULL,
DROP COLUMN "date",
DROP COLUMN "startTime",
DROP COLUMN "endTime";

-- A slot must end after it starts (not modelled by Prisma, enforced by the DB)
ALTER TABLE "location_availabilities"
ADD CONSTRAINT "location_availabilities_endsAt_after_startsAt" CHECK ("endsAt" > "startsAt");

-- CreateIndex
CREATE INDEX "location_availabilities_locationId_startsAt_idx" ON "location_availabilities"("locationId", "startsAt");
