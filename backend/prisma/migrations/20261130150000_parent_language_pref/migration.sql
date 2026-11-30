-- Parent's preferred language: controls the parent-app UI and the language Pravnya replies in.
-- "en" or "hi" today; left as TEXT so a future locale ("ta", "bn", ...) is an app-level addition
-- not a schema migration.
ALTER TABLE "Parent" ADD COLUMN "languagePref" TEXT NOT NULL DEFAULT 'en';
