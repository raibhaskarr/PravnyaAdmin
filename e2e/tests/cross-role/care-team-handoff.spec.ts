import { expect, test, type Page } from "@playwright/test";
import { ADMIN_APP_URL, BACKEND_URL, DEMO_PARENT, DEMO_THERAPIST, PARENT_APP_URL } from "../../support/env";
import { listGoals, loginParent, openTab, scriptAi } from "../../support/api";

async function signInAdmin(page: Page, email: string, password: string) {
  await page.goto(`${ADMIN_APP_URL}/login`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/tenant\/kids$/);
}

async function signInParent(page: Page, email: string, password: string) {
  await page.goto(PARENT_APP_URL);
  await page.getByRole("button", { name: /Sign in/ }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText(DEMO_PARENT.kidName, { exact: true }).first()).toBeVisible();
}

test.describe("care-team handoff: therapist to parent and back", () => {
  test("therapist publishes AAC and a home session, parent uses both, therapist verifies", async ({ page, request }) => {
    test.setTimeout(90_000);

    // Get the seeded child's goal/item ids only to make the deterministic fake AI response valid.
    // Creation, publishing, use and verification below all happen through the browser UI.
    const parentToken = await loginParent(request, DEMO_PARENT.email, DEMO_PARENT.password);
    const me = await (await request.get(`${BACKEND_URL}/api/parent-auth/me`, { headers: { Authorization: `Bearer ${parentToken}` } })).json();
    const kidId = me.kids[0].id as string;
    const goals = await listGoals(request, parentToken, kidId);
    const goal = goals[0];
    const itemId = goal.items[0].id;

    await scriptAi(request, "home-session-draft", {
      intro: "Let's practise one small skill together.",
      closing: "That is enough for today.",
      activities: [
        {
          goalId: goal.id,
          type: "EXPRESSIVE_LABEL",
          items: [itemId],
          trialsPerItem: 1,
          setup: "Put one familiar object on the table.",
          instruction: "Ask: What is this?",
          correctLooksLike: "Mira names the object within about five seconds.",
          prompts: [{ supportLevel: "VERBAL_PROMPT", say: "Give the first sound if needed." }],
          errorCorrection: "Model the word calmly and let Mira try again.",
          reinforcement: "Give a quick high five.",
          modality: "VERBAL",
          missesBeforeMovingOn: 2
        }
      ]
    });

    page.on("dialog", (dialog) => void dialog.accept());
    await signInAdmin(page, DEMO_THERAPIST.email, DEMO_THERAPIST.password);

    await test.step("BR-XROLE-001 therapist opens Mira's care record", async () => {
      await page.getByRole("row").filter({ hasText: "Mira Demo" }).click();
      await expect(page.getByRole("heading", { name: /Mira Demo/ })).toBeVisible();
    });

    await test.step("BR-XROLE-002 therapist creates and saves an AAC board", async () => {
      await page.getByRole("tab", { name: "AAC board" }).click();
      // The admin media-recovery suite runs against the same seeded child and can
      // leave a board behind. Reset it through the same browser flow before this
      // handoff test creates its own board.
      const deleteBoard = page.getByRole("button", { name: "Delete board", exact: true });
      const emptyBoard = page.getByRole("button", { name: "Empty board", exact: true });
      await expect(deleteBoard.or(emptyBoard)).toBeVisible({ timeout: 15_000 });
      if (await deleteBoard.isVisible()) {
        await deleteBoard.click();
        await expect(emptyBoard).toBeVisible();
      }
      await emptyBoard.click();
      const emptySquare = page.getByRole("button", { name: "Empty square 1,1", exact: true });
      await expect(emptySquare).toBeVisible({ timeout: 15_000 });
      await emptySquare.click();
      await page.getByLabel("Label", { exact: true }).fill("I want");
      await page.getByRole("button", { name: "Save board", exact: true }).click();
      await expect(page.getByText(/Saved\. It's on the family's phone/)).toBeVisible();
      await expect(page.getByRole("button", { name: "I want", exact: true })).toBeVisible();
    });

    await test.step("BR-XROLE-003 therapist drafts and publishes a home session", async () => {
      await page.getByRole("tab", { name: "Home sessions" }).click();
      await expect(page.getByText("New home session", { exact: true })).toBeVisible();
      const firstGoal = page.locator("label").filter({ has: page.locator('input[type="checkbox"]') }).first();
      await expect(firstGoal).toBeVisible();
      await firstGoal.click();
      await page.getByRole("button", { name: /Draft session/ }).click();
      await expect(page.getByText(/Drafted by Pravnya from the goals/)).toBeVisible();
      await page.getByRole("button", { name: "Publish to the parent", exact: true }).click();
      await expect(page.getByText("Published", { exact: true })).toBeVisible();
    });

    await test.step("BR-XROLE-003a therapist creates and publishes a picture schedule", async () => {
      await page.getByRole("tab", { name: "Visual schedules" }).click();
      await expect(page.getByText("New picture schedule", { exact: true })).toBeVisible();
      await page.getByPlaceholder("e.g. getting ready for the bath, 5 steps").fill("Morning routine");
      await page.getByRole("button", { name: "Blank", exact: true }).click();
      const labels = page.getByPlaceholder("Label (1-3 words)");
      await labels.nth(0).fill("Wash hands");
      await labels.nth(1).fill("Eat breakfast");
      await page.getByRole("button", { name: "Publish to parent", exact: true }).click();
      await expect(page.getByText("Published", { exact: true })).toBeVisible();
    });

    const parentPage = await page.context().newPage();
    try {
      await test.step("BR-XROLE-004 parent opens and uses the AAC board", async () => {
        await signInParent(parentPage, DEMO_PARENT.email, DEMO_PARENT.password);
        await parentPage.getByRole("button", { name: /talking board/ }).click();
        await expect(parentPage.getByText("Tap words to talk")).toBeVisible();
        await parentPage.getByRole("button", { name: "I want", exact: true }).click();
        await expect(parentPage.getByRole("button", { name: /Say: I want/ })).toBeVisible();

        // Closing the board exercises the same unmount/flush path as a parent leaving it.
        const close = parentPage.getByRole("button", { name: /Hold to close/ });
        await close.dispatchEvent("pointerdown");
        await parentPage.waitForTimeout(1_300);
        await expect(parentPage.getByText(DEMO_PARENT.kidName, { exact: true }).first()).toBeVisible();
        await parentPage.waitForTimeout(750);
      });

      await test.step("BR-XROLE-005 parent runs the therapist's home session", async () => {
        await openTab(parentPage, "Activities");
        await expect(parentPage.getByRole("heading", { name: "Sessions from your therapist" })).toBeVisible();
        await parentPage.getByRole("button", { name: "Start session", exact: true }).click();
        await expect(parentPage.getByRole("button", { name: "We're ready", exact: true })).toBeVisible();
        await parentPage.getByRole("button", { name: "We're ready", exact: true }).click();
        await parentPage.getByRole("button", { name: "Got it, let's start", exact: true }).click();
        await parentPage.getByRole("button", { name: "We're done, tell Pravnya how it went", exact: true }).click();
        await parentPage.getByRole("button", { name: /all on their own/i }).click();
        await parentPage.getByRole("button", { name: "Save and continue", exact: true }).click();
        await expect(parentPage.getByText(/Saved to Mira's progress/)).toBeVisible();
        await parentPage.getByRole("button", { name: "Done", exact: true }).click();
      });

      await test.step("BR-XROLE-005a parent opens and completes the picture schedule", async () => {
        await expect(parentPage.getByRole("heading", { name: "Picture schedules" })).toBeVisible();
        await parentPage.getByRole("button", { name: /Morning routine/ }).click();
        await expect(parentPage.getByRole("button", { name: /Now: Wash hands/ })).toBeVisible();
        await parentPage.getByRole("button", { name: /Done/ }).click();
        await parentPage.getByRole("button", { name: /Done/ }).click();
        await expect(parentPage.getByText("All done!", { exact: true })).toBeVisible();
        await parentPage.getByRole("button", { name: "Close", exact: true }).click();
        await parentPage.waitForTimeout(750);
      });
    } finally {
      await parentPage.close();
    }

    await test.step("BR-XROLE-006 therapist sees AAC usage and the completed session report", async () => {
      await page.getByRole("tab", { name: "AAC board" }).click();
      await expect(page.getByText(/How Mira is using the board/)).toBeVisible();
      await expect(page.getByText("words said", { exact: true })).toBeVisible();

      await page.getByRole("tab", { name: "Home sessions" }).click();
      await expect(page.getByText("Completed", { exact: true })).toBeVisible();
      await expect(page.getByText(/1 tries/)).toBeVisible();

      await page.getByRole("tab", { name: "Visual schedules" }).click();
      await expect(page.getByText(/opened on 1 day/)).toBeVisible();
    });
  });
});
