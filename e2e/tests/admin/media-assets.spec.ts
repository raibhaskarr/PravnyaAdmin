import { expect, test } from "@playwright/test";
import { ADMIN_APP_URL, DEMO_THERAPIST } from "../../support/env";
import { FAKE_SCAN } from "../../support/api";

test.describe("media asset recovery", () => {
  test("therapist can retry a failed schedule photo upload", async ({ page }) => {
    test.setTimeout(60_000);
    let failedOnce = false;

    await page.route("**/api/media", async (route) => {
      if (!failedOnce && route.request().method() === "POST") {
        failedOnce = true;
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ error: { message: "Photo storage temporarily unavailable" } })
        });
        return;
      }
      await route.continue();
    });

    await page.goto(`${ADMIN_APP_URL}/login`);
    await page.getByLabel("Email").fill(DEMO_THERAPIST.email);
    await page.getByLabel("Password").fill(DEMO_THERAPIST.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/tenant\/kids$/);

    await page.getByRole("row").filter({ hasText: "Mira Demo" }).click();
    await page.getByRole("tab", { name: "Visual schedules", exact: true }).click();
    await page.getByPlaceholder("e.g. getting ready for the bath, 5 steps").fill(`Upload retry ${Date.now()}`);
    await page.getByRole("button", { name: "Blank", exact: true }).click();

    const labels = page.getByPlaceholder("Label (1-3 words)");
    await labels.nth(0).fill("Wash hands");
    await labels.nth(1).fill("Eat breakfast");
    await page.getByRole("button", { name: "Picture for Wash hands", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Choose a picture" })).toBeVisible();

    const file = page.locator('input[type="file"]');
    await file.setInputFiles(FAKE_SCAN);
    await expect(page.getByText("Photo storage temporarily unavailable", { exact: true })).toBeVisible();
    await expect(page.getByRole("dialog", { name: "Choose a picture" })).toBeVisible();

    await file.setInputFiles(FAKE_SCAN);
    await expect(page.getByRole("dialog", { name: "Choose a picture" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Picture for Wash hands", exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Publish to parent", exact: true }).click();
    await expect(page.getByText("Published", { exact: true })).toBeVisible();
  });
});

test.describe("AAC voice asset recovery", () => {
  test("therapist can retry a failed AAC voice upload", async ({ page }) => {
    test.setTimeout(60_000);
    let failedOnce = false;

    await page.route("**/api/media/audio", async (route) => {
      if (!failedOnce && route.request().method() === "POST") {
        failedOnce = true;
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ error: { message: "Voice storage temporarily unavailable" } })
        });
        return;
      }
      await route.continue();
    });

    await page.goto(`${ADMIN_APP_URL}/login`);
    await page.getByLabel("Email").fill(DEMO_THERAPIST.email);
    await page.getByLabel("Password").fill(DEMO_THERAPIST.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/tenant\/kids$/);

    await page.getByRole("row").filter({ hasText: "Mira Demo" }).click();
    await page.getByRole("tab", { name: "AAC board", exact: true }).click();
    await page.getByRole("button", { name: "Empty board", exact: true }).click();
    await page.getByRole("button", { name: "Empty square 1,1", exact: true }).click();
    await page.getByLabel("Label", { exact: true }).fill("I want");

    await page.getByRole("button", { name: "Record a voice", exact: true }).click();
    await expect(page.getByRole("button", { name: "Stop recording", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Stop recording", exact: true }).click();
    await expect(page.getByText("Voice storage temporarily unavailable", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Record a voice", exact: true }).click();
    await expect(page.getByRole("button", { name: "Stop recording", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Stop recording", exact: true }).click();
    await expect(page.getByRole("button", { name: "Record again", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Use the device voice", exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Save board", exact: true }).click();
    await expect(page.getByText(/Saved\. It's on the family's phone/)).toBeVisible();
  });
});
