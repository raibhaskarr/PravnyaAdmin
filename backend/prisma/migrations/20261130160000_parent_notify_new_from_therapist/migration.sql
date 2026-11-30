-- Parent toggle for "something new from your care team" push notifications: fires when a
-- therapist publishes a HomeSession, sends a ProgressUpdate, or shares an IepPlan with this
-- parent's kid. Same opt-out shape as the other four notification columns.
ALTER TABLE "Parent" ADD COLUMN "notifyNewFromTherapist" BOOLEAN NOT NULL DEFAULT true;
