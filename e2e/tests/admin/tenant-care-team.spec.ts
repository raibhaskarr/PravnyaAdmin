import { expect, test, type Page } from "@playwright/test";
import { ADMIN_APP_URL, DEMO_TENANT_ADMIN, DEMO_THERAPIST } from "../../support/env";

async function signIn(page: Page, email: string, password: string) {
  await page.goto(`${ADMIN_APP_URL}/login`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/tenant\/kids$/);
}

test.describe("Tenant Admin care-team setup", () => {
  test("creates a parent and child, assigns a therapist, and the therapist sees the child", async ({ page }) => {
    test.setTimeout(60_000);
    const suffix = `${Date.now()}`;
    const parentEmail = `qa.parent.${suffix}@test.local`;
    const parentName = `QA Parent ${suffix}`;
    const kidName = `Asha${suffix}`;

    await signIn(page, DEMO_TENANT_ADMIN.email, DEMO_TENANT_ADMIN.password);

    await test.step("BR-TEN-001 tenant admin creates a parent with a child", async () => {
      await page.goto(`${ADMIN_APP_URL}/tenant/parents`);
      await page.getByRole("button", { name: "New parent", exact: true }).click();
      const dialog = page.getByRole("dialog");
      await dialog.getByLabel("Email", { exact: true }).fill(parentEmail);
      await dialog.getByLabel("Mobile", { exact: true }).fill("9876543210");
      await dialog.getByLabel("Father's name", { exact: true }).fill(parentName);
      await dialog.getByLabel("City", { exact: true }).fill("Pune");
      await dialog.getByLabel("First name", { exact: true }).fill(kidName);
      await dialog.getByLabel("Last name", { exact: true }).fill("Test");
      await dialog.getByLabel("Gender", { exact: true }).fill("Female");
      // PrimeReact renders the checkbox input visually hidden; click its visible label.
      await dialog.getByText("Demo Therapist", { exact: true }).click();
      await dialog.getByRole("button", { name: "Create parent", exact: true }).click();
      await expect(page.getByRole("row").filter({ hasText: parentEmail })).toBeVisible();
    });

    await test.step("BR-TEN-002 parent detail confirms the linked child", async () => {
      await page.getByRole("row").filter({ hasText: parentEmail }).click();
      await expect(page.getByRole("heading", { name: "QA", exact: true })).toBeVisible();
      await expect(page.getByRole("row").filter({ hasText: `${kidName} Test` })).toBeVisible();
    });

    await test.step("BR-TEN-003 assigned therapist sees the new child", async () => {
      await page.getByRole("button", { name: "Log out", exact: true }).click();
      await signIn(page, DEMO_THERAPIST.email, DEMO_THERAPIST.password);
      await expect(page.getByRole("row").filter({ hasText: `${kidName} Test` })).toBeVisible();
      await expect(page.getByText("Demo Therapist", { exact: true })).toBeVisible();
    });
  });
});
