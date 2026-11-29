-- Pushwoosh device registry and the three idempotency tables for the new reminder jobs.
-- Also parent-level toggles for each of the three notification kinds, defaulting to on.

ALTER TABLE "Parent" ADD COLUMN "notifyTherapySlots" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Parent" ADD COLUMN "notifyLogNudge" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Parent" ADD COLUMN "notifyWeeklyDigest" BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE "PushDevice" (
    "id" UUID NOT NULL,
    "parentId" UUID NOT NULL,
    "pushwooshHwid" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3),

    CONSTRAINT "PushDevice_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PushDevice_pushwooshHwid_key" ON "PushDevice"("pushwooshHwid");
CREATE INDEX "PushDevice_parentId_idx" ON "PushDevice"("parentId");

ALTER TABLE "PushDevice" ADD CONSTRAINT "PushDevice_parentId_fkey"
  FOREIGN KEY ("parentId") REFERENCES "Parent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ScheduleSlotReminder" (
    "id" UUID NOT NULL,
    "slotId" UUID NOT NULL,
    "forDate" DATE NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScheduleSlotReminder_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ScheduleSlotReminder_slotId_forDate_key" ON "ScheduleSlotReminder"("slotId", "forDate");

CREATE TABLE "DailyLogNudge" (
    "id" UUID NOT NULL,
    "kidId" UUID NOT NULL,
    "forDate" DATE NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DailyLogNudge_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DailyLogNudge_kidId_forDate_key" ON "DailyLogNudge"("kidId", "forDate");

CREATE TABLE "WeeklyDigestSent" (
    "id" UUID NOT NULL,
    "parentId" UUID NOT NULL,
    "weekStart" DATE NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeeklyDigestSent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "WeeklyDigestSent_parentId_weekStart_key" ON "WeeklyDigestSent"("parentId", "weekStart");

ALTER TABLE "WeeklyDigestSent" ADD CONSTRAINT "WeeklyDigestSent_parentId_fkey"
  FOREIGN KEY ("parentId") REFERENCES "Parent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
