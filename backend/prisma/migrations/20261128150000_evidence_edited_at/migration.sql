-- Parents can edit a logged entry after the fact; editedAt marks it so the therapist sees a change.
ALTER TABLE "GoalItemEvidence" ADD COLUMN "editedAt" TIMESTAMP(3);
