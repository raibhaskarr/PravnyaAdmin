-- Parent-level opt-out for visual-schedule reminders ("Time for X" pings from the picture-schedule
-- feature). Previously the only switch was per-schedule (VisualSchedule.remind); this is the
-- global off-switch surfaced in the Notifications card, same shape as the three existing toggles.
ALTER TABLE "Parent" ADD COLUMN "notifyVisualSchedules" BOOLEAN NOT NULL DEFAULT true;
