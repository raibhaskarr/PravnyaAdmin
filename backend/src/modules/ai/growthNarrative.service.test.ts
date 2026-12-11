import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { createGrowthNarrativeService, growthInputHash, type GrowthNarrativeInput, type GrowthNarrativeStore } from "./growthNarrative.service";

const input: GrowthNarrativeInput = {
  kidName: "Sam",
  languagePref: "en",
  goals: [
    {
      goalId: "goal-1",
      goalTitle: "Ask for help",
      skillName: "Functional communication",
      domainName: "Communication",
      trend: "up",
      evidenceCount: 6,
      environments: ["Home", "Sunrise"],
      last5Levels: [1, 2, 3, 4, 4],
      independenceLast5: 0.4,
      independencePrior: 0
    }
  ],
  recentMoments: [{ date: "2026-12-01", goalTitle: "Ask for help", title: "First independent success", environment: "Home" }],
  windowDays: 30
};

function fakeStore(): GrowthNarrativeStore & { rows: number; newEntries: number } {
  const rows = new Map<string, Awaited<ReturnType<GrowthNarrativeStore["findCache"]>>>();
  return {
    rows: 0,
    newEntries: 0,
    async findCache(kidId, inputHash) {
      return rows.get(`${kidId}:${inputHash}`) ?? null;
    },
    async countEvidenceSince() {
      return this.newEntries;
    },
    async saveCache(row) {
      rows.set(`${row.kidId}:${row.inputHash}`, row);
      this.rows += 1;
    }
  };
}

describe("growth narrative service", () => {
  test("creates a cache entry on a miss and returns it on the next request", async () => {
    const store = fakeStore();
    let calls = 0;
    const service = createGrowthNarrativeService(store, async (received) => {
      calls += 1;
      assert.equal(received.languagePref, "en");
      return { paragraph: "Sam is asking for help with less support. This is starting to show up at home.", highlightedGoalIds: ["goal-1"] };
    });

    const first = await service.get(input, "kid-1", "tenant-1");
    const second = await service.get(input, "kid-1", "tenant-1");
    assert.equal(calls, 1);
    assert.equal(store.rows, 1);
    assert.deepEqual(second, first);
  });

  test("regenerates after three new evidence entries", async () => {
    const store = fakeStore();
    let calls = 0;
    const service = createGrowthNarrativeService(store, async () => ({ paragraph: `Narrative ${++calls}. Two sentences here.`, highlightedGoalIds: [] }));
    await service.get(input, "kid-1", "tenant-1");
    store.newEntries = 2;
    await service.get(input, "kid-1", "tenant-1");
    assert.equal(calls, 1);
    store.newEntries = 3;
    await service.get(input, "kid-1", "tenant-1");
    assert.equal(calls, 2);
  });

  test("returns null when generation times out or otherwise fails", async () => {
    const store = fakeStore();
    const service = createGrowthNarrativeService(store, async () => null);
    assert.equal(await service.get(input, "kid-1", "tenant-1"), null);
  });

  test("hash changes with language preference but not goal ordering", () => {
    const reordered = { ...input, goals: [...input.goals].reverse() };
    assert.equal(growthInputHash(input), growthInputHash(reordered));
    assert.notEqual(growthInputHash(input), growthInputHash({ ...input, languagePref: "hi" }));
  });
});
