import { expect, test, type Page } from "@playwright/test";
import { ADMIN_APP_URL, DEMO_THERAPIST, DEMO_VIEWER } from "../../support/env";

async function signIn(page: Page, email: string, password: string) {
  await page.goto(`${ADMIN_APP_URL}/login`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/tenant\/kids$/);
}

test.describe("staff role boundaries", () => {
  test("viewer is read-only and therapist cannot open roster-management routes", async ({ page }) => {
    test.setTimeout(45_000);

    await test.step("BR-RBAC-001 viewer is redirected from tenant-admin profile", async () => {
      await signIn(page, DEMO_VIEWER.email, DEMO_VIEWER.password);
      await page.goto(`${ADMIN_APP_URL}/tenant/profile`);
      await expect(page).toHaveURL(/\/tenant\/kids$/);
      await expect(page.getByRole("button", { name: "New kid", exact: true })).toHaveCount(0);
    });

    await test.step("BR-RBAC-002 viewer can inspect but not edit a child record", async () => {
      await page.getByRole("row").filter({ hasText: "Mira Demo" }).click();
      await page.getByRole("tab", { name: "AAC board" }).click();
      // The shared E2E seed is also used by the media-recovery test, which may have
      // created the demo board already. A viewer may inspect either state, but never
      // receives editing controls.
      const boardOrEmpty = page.getByText("No talking board yet.", { exact: true }).or(page.getByText("I want", { exact: true }));
      await expect(boardOrEmpty).toBeVisible();
      await expect(page.getByRole("button", { name: "Save board", exact: true })).toHaveCount(0);
    });

    await test.step("BR-RBAC-003 therapist is redirected from parent management", async () => {
      await page.getByRole("button", { name: "Log out", exact: true }).click();
      await signIn(page, DEMO_THERAPIST.email, DEMO_THERAPIST.password);
      await page.goto(`${ADMIN_APP_URL}/tenant/parents`);
      await expect(page).toHaveURL(/\/tenant\/kids$/);
      await expect(page.getByText("Kids", { exact: true }).first()).toBeVisible();
    });
  });
});
