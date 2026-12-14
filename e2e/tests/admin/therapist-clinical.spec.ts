import { expect, test } from "@playwright/test";
import { ADMIN_APP_URL, DEMO_THERAPIST } from "../../support/env";
import { listStaffGoals, listStaffKids, loginStaff, scriptAi } from "../../support/api";

const evidence = (goalId: string) => ({
  hasEvidence: true,
  evidence: [
    {
      goalId,
      itemHint: null,
      outcome: "CORRECT",
      supportLevel: "INDEPENDENT",
      modality: "VERBAL",
      measurementValue: null,
      measurementUnit: null,
      measurementBoolean: null,
      measurementText: null,
      confidence: 0.94,
      excerpt: "Mira named the object without help."
    }
  ]
});

test.describe("therapist clinical workflows", () => {
  test("logs a session, drafts an IEP, edits it, and finalises it", async ({ page, request }) => {
    test.setTimeout(90_000);
    page.on("dialog", (dialog) => void dialog.accept());

    const staff = await loginStaff(request, DEMO_THERAPIST.email, DEMO_THERAPIST.password);
    const kids = await listStaffKids(request, staff.token);
    const demoKid = kids.find((kid) => `${kid.firstName} ${kid.lastName}` === "Mira Demo");
    expect(demoKid).toBeDefined();
    const goals = await listStaffGoals(request, staff.token, demoKid!.id);
    expect(goals.length).toBeGreaterThan(0);
    await scriptAi(request, "extract-evidence-from-note", evidence(goals[0].id));

    await page.goto(`${ADMIN_APP_URL}/login`);
    await page.getByLabel("Email").fill(DEMO_THERAPIST.email);
    await page.getByLabel("Password").fill(DEMO_THERAPIST.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/tenant\/kids$/);

    await test.step("BR-THER-001 therapist logs a session with AI review", async () => {
      await page.goto(`${ADMIN_APP_URL}/tenant/log`);
      await page.getByPlaceholder("Search for a kid by name...").fill("Mira");
      await page.getByRole("button", { name: "Mira Demo", exact: true }).click();
      await page.getByRole("button", { name: "AI-assisted (note, photo, or voice)", exact: true }).click();
      await page.getByRole("button", { name: "Write a note", exact: true }).click();
      await page.getByPlaceholder(/Describe what happened in this session/).fill("Mira named the object without help.");
      await page.getByRole("button", { name: "Review with AI", exact: true }).click();
      await expect(page.getByText("Found 1 piece of evidence", { exact: false })).toBeVisible();
      await page.getByRole("button", { name: "Add 1 approved", exact: true }).click();
      await expect(page.getByText(/Added 1 entry/)).toBeVisible();
    });

    await test.step("BR-THER-002 therapist drafts and edits an IEP", async () => {
      await page.goto(`${ADMIN_APP_URL}/tenant/kids`);
      await page.getByRole("row").filter({ hasText: "Mira Demo" }).click();
      await page.getByRole("tab", { name: "IEP", exact: true }).click();

      await scriptAi(request, "iep-plan-draft", {
        presentLevels: "Mira has been practising the seeded care-team goals across home and centre routines.",
        strengths: ["Mira is increasingly independent in familiar routines."],
        goals: goals.map((goal) => ({
          goalId: goal.id,
          baseline: "Mira has recent logged practice for this goal.",
          target: "Mira will complete this skill independently in 4 of 5 opportunities across 3 sessions.",
          strategies: ["Use a brief pause before prompting."],
          homePractice: ["Practise once during a familiar daily routine."]
        }))
      });

      await page.getByRole("button", { name: "Draft IEP", exact: true }).click();
      await expect(page.getByText("Drafted by Pravnya from the goals and logs. Check every line.", { exact: true })).toBeVisible();
      const firstTarget = page.getByLabel("Target by the review date").first();
      await firstTarget.fill("Mira will complete this skill independently in 5 of 5 opportunities across 3 sessions.");
      await page.getByRole("button", { name: "Save draft", exact: true }).click();
      await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    });

    await test.step("BR-THER-003 therapist finalises the IEP", async () => {
      await page.getByRole("button", { name: "Finalise plan", exact: true }).click();
      await expect(page.getByText(/finalised/i).first()).toBeVisible();
      await expect(page.getByText("Not shared with the parent", { exact: true })).toBeVisible();
    });
  });
});
