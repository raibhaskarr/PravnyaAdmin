import { expect, test } from "@playwright/test";
import { createFamily, signIn } from "../../support/api";

test.describe("parent mobile resilience and keyboard access", () => {
  test("mobile home has no horizontal overflow and the composer/actions are keyboard reachable", async ({ page, request }) => {
    const family = await createFamily(request);
    await signIn(page, family.email, family.password, family.kidNames[0]);

    const dimensions = await page.evaluate(() => ({ bodyWidth: document.body.scrollWidth, viewportWidth: document.documentElement.clientWidth }));
    expect(dimensions.bodyWidth).toBeLessThanOrEqual(dimensions.viewportWidth + 1);

    const nav = page.getByRole("navigation").last();
    await expect(nav).toBeVisible();
    await expect(nav.getByRole("button")).toHaveCount(5);

    const composer = page.getByPlaceholder(/Ask Pravnya anything about/);
    await composer.fill("keyboard navigation");
    await composer.focus();
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveText("Send");
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveAttribute("aria-label", "Log with a photo or voice note");
    await page.keyboard.press("Enter");
    await expect(page.getByText("What happened?", { exact: true })).toBeVisible();
  });
});
