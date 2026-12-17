import { expect, test, type Page } from "@playwright/test";
import { ADMIN_APP_URL, BACKEND_URL, DEMO_PARENT, DEMO_THERAPIST, PARENT_APP_URL } from "../../support/env";
import { listStaffGoals, listStaffKids, loginParent, loginStaff, scriptAi } from "../../support/api";

async function signInAdmin(page: Page) {
  await page.goto(`${ADMIN_APP_URL}/login`);
  await page.getByLabel("Email").fill(DEMO_THERAPIST.email);
  await page.getByLabel("Password").fill(DEMO_THERAPIST.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/tenant\/kids$/);
}

async function signInParent(page: Page) {
  await page.goto(PARENT_APP_URL);
  await page.getByRole("button", { name: /Sign in/ }).click();
  await page.getByLabel("Email").fill(DEMO_PARENT.email);
  await page.getByLabel("Password").fill(DEMO_PARENT.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText(DEMO_PARENT.kidName, { exact: true }).first()).toBeVisible();
}

test("therapist shares an IEP and parent opens it, creating a read receipt", async ({ page, request }) => {
  test.setTimeout(90_000);
  page.on("dialog", (dialog) => void dialog.accept());

  const staff = await loginStaff(request, DEMO_THERAPIST.email, DEMO_THERAPIST.password);
  const staffKids = await listStaffKids(request, staff.token);
  const demoKid = staffKids.find((kid) => `${kid.firstName} ${kid.lastName}` === "Mira Demo");
  expect(demoKid).toBeDefined();
  const goals = await listStaffGoals(request, staff.token, demoKid!.id);
  expect(goals.length).toBeGreaterThan(0);
  await scriptAi(request, "iep-plan-draft", {
    presentLevels: "Mira has recent practice across home and centre routines.",
    strengths: ["Mira is building independence in familiar routines."],
    goals: goals.map((goal) => ({
      goalId: goal.id,
      baseline: "Recent practice is recorded for this goal.",
      target: "Mira will complete this skill independently in 4 of 5 opportunities across 3 sessions.",
      strategies: ["Use a short pause before prompting."],
      homePractice: ["Practise once in a familiar routine."]
    }))
  });

  await signInAdmin(page);
  await page.getByRole("row").filter({ hasText: "Mira Demo" }).click();
  await page.getByRole("tab", { name: "IEP", exact: true }).click();
  await page.getByRole("button", { name: "Draft IEP", exact: true }).click();
  await expect(page.getByText("Drafted by Pravnya from the goals and logs. Check every line.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Finalise plan", exact: true }).click();
  await expect(page.getByText(/finalised/i).first()).toBeVisible();
  // Earlier runs can leave older finalized plans in the shared demo record; share
  // the current plan card rather than requiring the button collection to be unique.
  await page.getByRole("button", { name: "Share with parent", exact: true }).first().click();
  await expect(page.getByText(/Shared with the parent/)).toBeVisible();

  const parentPage = await page.context().newPage();
  try {
    await signInParent(parentPage);
    const planCard = parentPage.getByRole("button", { name: /See the plan/ });
    await expect(planCard).toBeVisible();
    await expect(planCard.getByText("New", { exact: true })).toBeVisible();
    await planCard.click();
    // The plan title is intentionally a paragraph in the parent reading view, not a
    // document heading. Assert the visible title without imposing the wrong semantics.
    await expect(parentPage.getByText("Mira's plan", { exact: true })).toBeVisible();
    await expect(parentPage.getByText("Aiming for:", { exact: true }).first()).toBeVisible();

    const parentToken = await loginParent(request, DEMO_PARENT.email, DEMO_PARENT.password);
    const plans = await (await request.get(`${BACKEND_URL}/api/parent-kids/${demoKid!.id}/iep-plans`, { headers: { Authorization: `Bearer ${parentToken}` } })).json();
    expect(plans[0].readAt).toBeTruthy();
  } finally {
    await parentPage.close();
  }
});
