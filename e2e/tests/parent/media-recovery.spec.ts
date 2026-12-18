import { expect, test } from "@playwright/test";
import { BACKEND_URL } from "../../support/env";
import { createFamily, listGoals, scriptAi, signIn } from "../../support/api";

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
      confidence: 0.91,
      excerpt: "The child completed the skill without help."
    }
  ]
});

test.describe("media and provider recovery", () => {
  test("an AI provider failure leaves the note available and succeeds on retry", async ({ page, request }) => {
    const family = await createFamily(request, { goals: 1 });
    const [goal] = await listGoals(request, family.token, family.kidIds[0]);
    let failed = false;
    await page.route("**/api/parent-kids/*/goals/extract-evidence", async (route) => {
      if (!failed) {
        failed = true;
        await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: { message: "AI temporarily unavailable" } }) });
      } else {
        await route.continue();
      }
    });

    await signIn(page, family.email, family.password, family.kidNames[0]);
    await page.getByRole("button", { name: "Log with a photo or voice note" }).click();
    await page.locator("textarea").fill("We practised the skill after dinner.");
    await page.getByRole("button", { name: "Review with AI", exact: true }).click();
    await expect(page.getByText("AI temporarily unavailable", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Review with AI", exact: true })).toBeEnabled();

    await scriptAi(request, "extract-evidence-from-note", evidence(goal.id));
    await page.getByRole("button", { name: "Review with AI", exact: true }).click();
    await expect(page.getByText("Found 1 piece of evidence", { exact: false })).toBeVisible();
  });

  test("microphone denial explains the recovery path without entering recording state", async ({ page, request }) => {
    await page.addInitScript(() => {
      const current = navigator.mediaDevices;
      Object.defineProperty(navigator, "mediaDevices", {
        configurable: true,
        value: {
          ...(current ?? {}),
          getUserMedia: async () => {
            throw new DOMException("Permission denied", "NotAllowedError");
          }
        }
      });
    });

    const family = await createFamily(request);
    await signIn(page, family.email, family.password, family.kidNames[0]);
    await page.getByRole("button", { name: "Log with a photo or voice note" }).click();
    await page.getByRole("button", { name: "Voice", exact: true }).click();
    await page.getByRole("button", { name: "Start recording", exact: true }).click();
    await expect(page.getByText(/Couldn't access the microphone/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Start recording", exact: true })).toBeVisible();
    await expect(page.getByText("Recording...", { exact: true })).toHaveCount(0);
  });
});
