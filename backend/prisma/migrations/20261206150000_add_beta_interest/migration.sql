CREATE TABLE "BetaInterest" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "interest" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "workflow" TEXT NOT NULL,
    "feedback" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'pravnya.com',
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BetaInterest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "BetaInterest_email_idx" ON "BetaInterest"("email");
CREATE INDEX "BetaInterest_status_createdAt_idx" ON "BetaInterest"("status", "createdAt");
