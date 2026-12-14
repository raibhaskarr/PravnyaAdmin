import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { createFamily, openTab, signIn } from "../../support/api";

function violationSummary(results: Awaited<ReturnType<AxeBuilder["analyze"]>>) {
  return results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    nodes: violation.nodes.map((node) => node.target)
  }));
}

async function audit(page: Page, surface: string) {
  await expect(page.locator("body")).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violationSummary(results), `axe violations on ${surface}`).toEqual([]);
}

test.describe("parent WCAG route/state audit", () => {
  test("public and authenticated parent surfaces have no automated WCAG A/AA violations", async ({ page, request }) => {
    await page.goto("/");
    await audit(page, "Welcome");

    await page.getByRole("button", { name: /already have an account/i }).click();
    await audit(page, "Sign in");

    await page.goto("/delete-account");
    await audit(page, "Delete account information");

    const family = await createFamily(request);
    await signIn(page, family.email, family.password, family.kidNames[0]);
    await audit(page, "Home");

    for (const tab of ["Goals", "Growth", "Activities", "Profile"] as const) {
      await openTab(page, tab);
      await audit(page, tab);
    }

    await openTab(page, "Home");
    await page.getByLabel("Log with a photo or voice note").click();
    await expect(page.getByText("What happened?", { exact: true })).toBeVisible();
    await audit(page, "Log a session");
  });
});
