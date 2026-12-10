import { createHash } from "node:crypto";
import { z } from "zod";
import { createExecutionContext } from "@pravnix/ai-core";
import { prisma } from "../../config/prisma";
import { assertCanAccessKid } from "../../common/access/kidAccess";
import { assertOwnsKid } from "../../common/access/parentKidAccess";
import { notFound } from "../../common/errors/AppError";
import type { AuthUser } from "../../common/middleware/auth";
import { orchestrator } from "./ai.platform";

const CACHE_TTL_MS = 86_400_000;
const REGENERATE_AFTER_NEW_ENTRIES = 3;
const MODEL = "claude-haiku-4-5";
const WINDOW_DAYS = 30;

export type GrowthLanguage = "en" | "hi";

export interface GrowthNarrativeInput {
  kidName: string;
  languagePref: GrowthLanguage;
  goals: Array<{
    goalId: string;
    goalTitle: string;
    skillName: string;
    domainName: string;
    trend: "up" | "steady" | "emerging";
    evidenceCount: number;
    environments: string[];
    last5Levels: number[];
    independenceLast5: number;
    independencePrior: number;
  }>;
  recentMoments: Array<{ date: string; goalTitle: string; title: string; environment: string }>;
  windowDays: number;
}

export interface GrowthNarrative {
  paragraph: string;
  highlightedGoalIds: string[];
  generatedAt: string;
  model: string;
  inputHash: string;
}

type CachedNarrative = {
  kidId: string;
  inputHash: string;
  paragraph: string;
  highlightedGoalIds: string[];
  model: string;
  language: string;
  generatedAt: Date;
};

export interface GrowthNarrativeStore {
  findCache(kidId: string, inputHash: string): Promise<CachedNarrative | null>;
  countEvidenceSince(kidId: string, since: Date): Promise<number>;
  saveCache(row: CachedNarrative): Promise<void>;
}

export type GrowthNarrativeGenerator = (input: GrowthNarrativeInput, tenantId: string) => Promise<{ paragraph: string; highlightedGoalIds: string[] } | null>;

const SYSTEM_PROMPT =
  "You write a two-sentence Growth summary for a parent of an autistic child in therapy. " +
  "Turn only the structured evidence below into a concrete, readable story. Sentence one says what quietly improved in the last " +
  "30 days and names one or two specific skills. Use concrete evidence such as a change from support to independence, the last five tries, " +
  "or a skill showing up in more than one environment. Sentence two says either what is starting to transfer across environments or one " +
  "small thing to try next at home, but only when the data supports it. No praise words, no clinical jargon, no diagnosis, no predictions, " +
  "and no invented facts or numbers. Mention only skills, environments, counts, and trajectories present in the input. Keep the paragraph to " +
  "two sentences and 60 words or fewer. Match the language preference. Respond with only JSON matching {paragraph, highlightedGoalIds}.";

function languageInstruction(language: GrowthLanguage) {
  return language === "hi"
    ? "Write in natural, everyday Hindi in Devanagari. Keep skill names and the child's name readable; common English therapy words are acceptable."
    : "Write in simple Indian English.";
}

const aiSchema = z.object({ paragraph: z.string().trim().min(1).max(500), highlightedGoalIds: z.array(z.string()).max(2) });

function wordCount(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function normalizeParagraph(text: string) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  return wordCount(cleaned) <= 60 ? cleaned : null;
}

function sortObject(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortObject);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, sortObject(item)]));
  }
  return value;
}

export function normalizeGrowthInput(input: GrowthNarrativeInput): GrowthNarrativeInput {
  return {
    ...input,
    goals: [...input.goals]
      .map((goal) => ({ ...goal, environments: [...goal.environments].sort(), last5Levels: [...goal.last5Levels] }))
      .sort((a, b) => a.goalId.localeCompare(b.goalId)),
    recentMoments: [...input.recentMoments].sort((a, b) => `${a.date}|${a.goalTitle}|${a.title}`.localeCompare(`${b.date}|${b.goalTitle}|${b.title}`))
  };
}

export function growthInputHash(input: GrowthNarrativeInput) {
  return createHash("sha256").update(JSON.stringify(sortObject(normalizeGrowthInput(input)))).digest("hex");
}

async function generateWithAi(input: GrowthNarrativeInput, tenantId: string) {
  const validGoalIds = new Set(input.goals.map((goal) => goal.goalId));
  const result = await orchestrator.executeStructured({
    name: "pravnyaadmin.growth-narrative",
    provider: "claude",
    request: {
      systemPrompt: SYSTEM_PROMPT,
      messages: [{ role: "user", content: [{ type: "text", text: `${languageInstruction(input.languagePref)}\n\nStructured Growth input:\n${JSON.stringify(input)}` }] }],
      options: { modelOverride: MODEL, maxOutputTokens: 200, timeoutMs: 3_000, temperature: 0.2, maxRetries: 0 },
      executionContext: createExecutionContext({ productId: "pravnyaadmin", tenantId, featureId: "growth-narrative", dataClassification: "Confidential" })
    },
    schema: aiSchema,
    maxRepairAttempts: 0
  });
  if (!result.success) return null;
  const paragraph = normalizeParagraph(result.value.paragraph);
  if (!paragraph) return null;
  return { paragraph, highlightedGoalIds: result.value.highlightedGoalIds.filter((id) => validGoalIds.has(id)).slice(0, 2) };
}

const prismaStore: GrowthNarrativeStore = {
  async findCache(kidId, inputHash) {
    return prisma.growthNarrativeCache.findUnique({ where: { kidId_inputHash: { kidId, inputHash } } });
  },
  async countEvidenceSince(kidId, since) {
    return prisma.goalItemEvidence.count({ where: { createdAt: { gt: since }, goalItem: { goal: { kidId } } } });
  },
  async saveCache(row) {
    await prisma.growthNarrativeCache.upsert({
      where: { kidId_inputHash: { kidId: row.kidId, inputHash: row.inputHash } },
      create: row,
      update: { paragraph: row.paragraph, highlightedGoalIds: row.highlightedGoalIds, model: row.model, language: row.language, generatedAt: row.generatedAt }
    });
  }
};

export function createGrowthNarrativeService(store: GrowthNarrativeStore = prismaStore, generate: GrowthNarrativeGenerator = generateWithAi) {
  return {
    async get(input: GrowthNarrativeInput, kidId: string, tenantId: string): Promise<GrowthNarrative | null> {
      const inputHash = growthInputHash(input);
      const cached = await store.findCache(kidId, inputHash);
      if (cached) {
        const newEntries = await store.countEvidenceSince(kidId, cached.generatedAt);
        if (Date.now() - cached.generatedAt.getTime() < CACHE_TTL_MS && newEntries < REGENERATE_AFTER_NEW_ENTRIES) {
          return { paragraph: cached.paragraph, highlightedGoalIds: cached.highlightedGoalIds, generatedAt: cached.generatedAt.toISOString(), model: cached.model, inputHash: cached.inputHash };
        }
      }

      const generated = await generate(input, tenantId);
      if (!generated) return null;
      const generatedAt = new Date();
      await store.saveCache({ kidId, inputHash, paragraph: generated.paragraph, highlightedGoalIds: generated.highlightedGoalIds, model: MODEL, language: input.languagePref, generatedAt });
      return { ...generated, generatedAt: generatedAt.toISOString(), model: MODEL, inputHash };
    }
  };
}

type GrowthEvidence = { logDate: Date | null; outcome: string; supportLevel: string; centre: { name: string } | null; itemName: string | null };
type GrowthGoalRow = { id: string; title: string; canonicalSkill: { name: string; domain: { name: string } }; items: Array<{ evidence: GrowthEvidence[] }> };

const LEVELS: Record<string, number> = { NOT_OBSERVED: 1, UNKNOWN: 1, INCORRECT: 1, ATTEMPTED: 2, PARTIAL: 3, CORRECT: 4 };
const levelFor = (outcome: string) => LEVELS[outcome] ?? 1;
const average = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0);
const environment = (centre: { name: string } | null) => centre?.name ?? "Home";

function goalEvidence(goal: GrowthGoalRow) {
  return goal.items.flatMap((item) => item.evidence).sort((a, b) => (a.logDate?.getTime() ?? 0) - (b.logDate?.getTime() ?? 0));
}

function buildGoalSummary(goal: GrowthGoalRow) {
  const evidence = goalEvidence(goal);
  const levels = evidence.map((item) => levelFor(item.outcome));
  const half = Math.max(1, Math.floor(evidence.length / 2));
  const earlyAvg = average(levels.slice(0, half));
  const recentAvg = average(levels.slice(-half));
  const trend: GrowthNarrativeInput["goals"][number]["trend"] = evidence.length < 3 ? "emerging" : recentAvg - earlyAvg >= 0.6 ? "up" : "steady";
  const recent = evidence.slice(-5);
  const prior = evidence.slice(0, -5);
  const independent = (items: GrowthEvidence[]) => (items.length ? items.filter((item) => item.outcome === "CORRECT" && item.supportLevel === "INDEPENDENT").length / items.length : 0);
  return {
    goalId: goal.id,
    goalTitle: goal.title,
    skillName: goal.canonicalSkill.name,
    domainName: goal.canonicalSkill.domain.name,
    trend,
    evidenceCount: evidence.length,
    environments: [...new Set(evidence.map((item) => environment(item.centre)))],
    last5Levels: recent.map((item) => levelFor(item.outcome)),
    independenceLast5: independent(recent),
    independencePrior: independent(prior)
  };
}

function buildMoments(goals: GrowthGoalRow[]) {
  const moments: GrowthNarrativeInput["recentMoments"] = [];
  for (const goal of goals) {
    const evidence = goalEvidence(goal).filter((item) => item.logDate);
    const seen = new Set<string>();
    let firstCorrect = false;
    for (const item of evidence) {
      const env = environment(item.centre);
      const isNew = !seen.has(env);
      const hadEnvironment = seen.size > 0;
      seen.add(env);
      if (item.outcome === "CORRECT" && !firstCorrect) {
        firstCorrect = true;
        moments.push({ date: item.logDate!.toISOString(), goalTitle: goal.title, title: item.itemName ? `Got "${item.itemName}" right for the first time` : "First independent success", environment: env });
      } else if (isNew && hadEnvironment) {
        moments.push({ date: item.logDate!.toISOString(), goalTitle: goal.title, title: `First time this showed up at ${env}`, environment: env });
      }
    }
  }
  return moments.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
}

async function inputForAuthorizedKid(kidId: string, tenantId: string) {
  const kid = await prisma.kid.findUnique({ where: { id: kidId }, select: { firstName: true, parent: { select: { languagePref: true } } } });
  if (!kid) throw notFound("Kid not found");
  const goals = await prisma.goal.findMany({
    where: { kidId },
    select: {
      id: true,
      title: true,
      canonicalSkill: { select: { name: true, domain: { select: { name: true } } } },
      items: {
        select: {
          customText: true,
          canonicalSkillItem: { select: { displayName: true } },
          evidence: { orderBy: { logDate: "asc" }, select: { logDate: true, outcome: true, supportLevel: true, centre: { select: { name: true } } } }
        }
      }
    }
  });
  const rows: GrowthGoalRow[] = goals.map((goal) => ({
    ...goal,
    items: goal.items.map((item) => ({ evidence: item.evidence.map((entry) => ({ ...entry, itemName: item.customText ?? item.canonicalSkillItem?.displayName ?? null })) }))
  }));
  const summaries = rows.map(buildGoalSummary).filter((goal) => goal.evidenceCount > 0);
  if (!summaries.length) return { tenantId, input: null as GrowthNarrativeInput | null };
  return {
    tenantId,
    input: {
      kidName: kid.firstName,
      languagePref: kid.parent?.languagePref === "hi" ? "hi" : "en",
      goals: summaries,
      recentMoments: buildMoments(rows),
      windowDays: WINDOW_DAYS
    } satisfies GrowthNarrativeInput
  };
}

export const growthNarrativeService = {
  async forParent(parentId: string, kidId: string) {
    const owned = await assertOwnsKid(parentId, kidId);
    const data = await inputForAuthorizedKid(kidId, owned.tenantId);
    if (!data.input) return null;
    return createGrowthNarrativeService().get(data.input, kidId, data.tenantId);
  },

  async forStaff(user: AuthUser, kidId: string) {
    const accessible = await assertCanAccessKid(user, kidId);
    const data = await inputForAuthorizedKid(kidId, accessible.tenantId);
    if (!data.input) return null;
    return createGrowthNarrativeService().get(data.input, kidId, data.tenantId);
  }
};
