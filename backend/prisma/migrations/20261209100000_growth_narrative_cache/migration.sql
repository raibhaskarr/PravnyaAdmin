-- Cache parent-facing Growth V2 narratives by the normalized structured input.
CREATE TABLE "GrowthNarrativeCache" (
    "id" UUID NOT NULL,
    "kidId" UUID NOT NULL,
    "inputHash" TEXT NOT NULL,
    "paragraph" TEXT NOT NULL,
    "highlightedGoalIds" TEXT[] NOT NULL,
    "model" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GrowthNarrativeCache_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "GrowthNarrativeCache_kidId_inputHash_key" ON "GrowthNarrativeCache"("kidId", "inputHash");
CREATE INDEX "GrowthNarrativeCache_kidId_generatedAt_idx" ON "GrowthNarrativeCache"("kidId", "generatedAt");

ALTER TABLE "GrowthNarrativeCache" ADD CONSTRAINT "GrowthNarrativeCache_kidId_fkey"
  FOREIGN KEY ("kidId") REFERENCES "Kid"("id") ON DELETE CASCADE ON UPDATE CASCADE;
