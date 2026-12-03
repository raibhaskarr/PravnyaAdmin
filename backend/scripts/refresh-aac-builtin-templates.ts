/**
 * Refresh selected built-in AAC template rows from the code constants.
 *
 * `ensureBuiltInBoards` is create-only — once a `builtInKey` row exists in
 * `AacBoardTemplate`, code changes to BUILT_IN_BOARDS never propagate to it.
 * This script deletes the rows for a specific set of keys and immediately
 * re-runs ensureBuiltInBoards, so the next copy of those templates reflects
 * the current code.
 *
 * Scope of this run:
 *   mealtime:en, mealtime:hi           (English label fix, #40)
 *   core-24:en, core-24:hi             ("I" pronoun label fix, #42)
 *   people:en, people:hi               ("I" pronoun label fix, #42)
 *   bedtime:en, bedtime:hi             ("I" pronoun label fix, #42)
 *   school-16:en, school-16:hi         ("I" pronoun label fix, #42)
 *   words-together:en, words-together:hi ("I" pronoun label fix, #42)
 *
 * What this touches
 * - DROPS and re-creates the specified rows in `AacBoardTemplate`.
 *
 * What this does NOT touch
 * - `AacBoard` rows (per-kid snapshots). Children keep whatever is saved
 *   on their own board until they or their therapist edits it.
 *
 * Safety
 * - Idempotent. Running it again is fine; it just deletes and re-creates
 *   the same set.
 * - Prints a plan, asks nothing, exits with a clear log of what changed.
 * - Run with `DRY_RUN=1` first to see the plan without writing.
 *
 * Run on prod:
 *   DRY_RUN=1 node --import tsx scripts/refresh-aac-builtin-templates.ts
 *   node --import tsx scripts/refresh-aac-builtin-templates.ts
 */

import { prisma } from "../src/config/prisma";
import { ensureBuiltInBoards } from "../src/modules/aac/aac.service";

const KEYS_TO_REFRESH = [
  "mealtime:en", "mealtime:hi",
  "core-24:en", "core-24:hi",
  "people:en", "people:hi",
  "bedtime:en", "bedtime:hi",
  "school-16:en", "school-16:hi",
  "words-together:en", "words-together:hi",
] as const;

async function main() {
  const dryRun = process.env.DRY_RUN === "1";
  const label = dryRun ? "[DRY RUN] " : "";

  const existing = await prisma.aacBoardTemplate.findMany({
    where: { builtInKey: { in: [...KEYS_TO_REFRESH] } },
    select: { id: true, builtInKey: true, name: true, language: true, updatedAt: true },
  });

  console.log(`${label}Found ${existing.length} rows to refresh:`);
  for (const t of existing) {
    console.log(`  - ${t.builtInKey} (${t.name}, ${t.language}, last touched ${t.updatedAt.toISOString()})`);
  }

  if (dryRun) {
    console.log(`\n${label}No changes written. Re-run without DRY_RUN=1 to apply.`);
    await prisma.$disconnect();
    return;
  }

  const del = await prisma.aacBoardTemplate.deleteMany({
    where: { builtInKey: { in: [...KEYS_TO_REFRESH] } },
  });
  console.log(`\nDeleted ${del.count} template rows.`);

  console.log("Re-running ensureBuiltInBoards() to re-create from code…");
  await ensureBuiltInBoards();

  const recreated = await prisma.aacBoardTemplate.findMany({
    where: { builtInKey: { in: [...KEYS_TO_REFRESH] } },
    select: { builtInKey: true, updatedAt: true },
    orderBy: { builtInKey: "asc" },
  });
  console.log(`\nRe-created ${recreated.length} rows:`);
  for (const t of recreated) {
    console.log(`  - ${t.builtInKey} (created ${t.updatedAt.toISOString()})`);
  }

  console.log("\nDone. Existing kids' AacBoard rows are unchanged on purpose.");
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
