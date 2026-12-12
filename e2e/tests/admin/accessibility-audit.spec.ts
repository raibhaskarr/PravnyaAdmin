import { expect, test, type Page } from "@playwright/test";
import { ADMIN_APP_URL, DEMO_THERAPIST, SUPERADMIN } from "../../support/env";

async function signIn(page: Page, email: string, password: string) {
  await page.goto(`${ADMIN_APP_URL}/login`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

async function expectNamedVisibleControls(scope: import("@playwright/test").Locator) {
  const unnamed = await scope.evaluateAll((elements) =>
    elements
      .filter((element) => {
        const label = element.getAttribute("aria-label")?.trim();
        const title = element.getAttribute("title")?.trim();
        const text = (element.textContent ?? "").replace(/\s+/g, " ").trim();
        return !label && !title && !text;
      })
      .map((element) => ({ tag: element.tagName, html: element.outerHTML.slice(0, 220) }))
  );
  expect(unnamed, `Unnamed visible controls: ${JSON.stringify(unnamed)}`).toEqual([]);
}

test.describe("admin accessible names and keyboard paths", () => {
  test("superadmin tenant and taxonomy surfaces expose named controls", async ({ page }) => {
    await signIn(page, SUPERADMIN.email, SUPERADMIN.password);
    await expect(page).toHaveURL(/\/admin\/tenants$/);
    await expectNamedVisibleControls(page.locator("button:visible, a:visible"));

    const nav = page.getByRole("navigation").first();
    await expectNamedVisibleControls(nav.locator("button:visible, a:visible"));
    await page.getByRole("link", { name: "Taxonomy", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Canonical Taxonomy", exact: true })).toBeVisible();
    await expectNamedVisibleControls(page.locator("button:visible, a:visible"));
  });

  test("therapist care-record actions have names and keyboard focus", async ({ page }) => {
    await signIn(page, DEMO_THERAPIST.email, DEMO_THERAPIST.password);
    await expect(page).toHaveURL(/\/tenant\/kids$/);
    await expectNamedVisibleControls(page.locator("button:visible, a:visible"));

    await page.getByRole("row").filter({ hasText: "Mira Demo" }).click();
    await expect(page.getByRole("heading", { name: /Mira Demo/ })).toBeVisible();
    await expectNamedVisibleControls(page.locator("button:visible, a:visible"));

    const tabs = page.getByRole("tab");
    await expect(tabs.first()).toBeVisible();
    await tabs.first().focus();
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveAttribute("role", "tab");
  });
});
