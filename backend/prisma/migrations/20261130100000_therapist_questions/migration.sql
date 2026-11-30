-- Parents save Ask Pravnya questions for a specific linked therapist to answer.
-- The therapist sees the open list on the kid's admin panel; marking one discussed stamps
-- resolvedAt + resolvedByUserId.

CREATE TABLE "TherapistQuestion" (
    "id" UUID NOT NULL,
    "kidId" UUID NOT NULL,
    "parentId" UUID NOT NULL,
    "therapistId" UUID,
    "text" TEXT NOT NULL,
    "context" TEXT,
    "askedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "resolvedByUserId" UUID,

    CONSTRAINT "TherapistQuestion_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "TherapistQuestion_kidId_resolvedAt_idx" ON "TherapistQuestion"("kidId", "resolvedAt");
CREATE INDEX "TherapistQuestion_therapistId_resolvedAt_idx" ON "TherapistQuestion"("therapistId", "resolvedAt");
CREATE INDEX "TherapistQuestion_parentId_idx" ON "TherapistQuestion"("parentId");

ALTER TABLE "TherapistQuestion" ADD CONSTRAINT "TherapistQuestion_kidId_fkey"
  FOREIGN KEY ("kidId") REFERENCES "Kid"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TherapistQuestion" ADD CONSTRAINT "TherapistQuestion_parentId_fkey"
  FOREIGN KEY ("parentId") REFERENCES "Parent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TherapistQuestion" ADD CONSTRAINT "TherapistQuestion_therapistId_fkey"
  FOREIGN KEY ("therapistId") REFERENCES "Therapist"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "TherapistQuestion" ADD CONSTRAINT "TherapistQuestion_resolvedByUserId_fkey"
  FOREIGN KEY ("resolvedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
