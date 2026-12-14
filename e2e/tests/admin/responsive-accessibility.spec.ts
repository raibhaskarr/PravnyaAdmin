import { expect, test } from "@playwright/test";
import { ADMIN_APP_URL, SUPERADMIN } from "../../support/env";

test.use({ viewport: { width: 390, height: 844 } });

test("admin mobile shell exposes keyboard-operable navigation without horizontal overflow", async ({ page }) => {
  await page.goto(`${ADMIN_APP_URL}/login`);
  await page.getByLabel("Email").fill(SUPERADMIN.email);
  await page.getByLabel("Password").fill(SUPERADMIN.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/tenants$/);

  const dimensions = await page.evaluate(() => ({ bodyWidth: document.body.scrollWidth, viewportWidth: document.documentElement.clientWidth }));
  expect(dimensions.bodyWidth).toBeLessThanOrEqual(dimensions.viewportWidth + 1);

  const open = page.getByRole("button", { name: "Open navigation" });
  await expect(open).toBeVisible();
  await open.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Close navigation" })).toBeVisible();
  await expect(page.getByText("Tenants", { exact: true }).first()).toBeVisible();

  const close = page.getByRole("button", { name: "Close navigation" });
  await close.focus();
  await page.keyboard.press("Enter");
  await expect(close).toHaveCount(0);
});
