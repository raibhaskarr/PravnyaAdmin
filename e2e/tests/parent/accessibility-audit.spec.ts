import { expect, test, type Locator } from "@playwright/test";
import { createFamily, openTab, signIn } from "../../support/api";

async function expectNamedVisibleControls(scope: Locator) {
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

test.describe("parent accessible names and keyboard paths", () => {
  test("home and logging surfaces expose named controls", async ({ page, request }) => {
    const family = await createFamily(request);
    await signIn(page, family.email, family.password, family.kidNames[0]);

    await expectNamedVisibleControls(page.locator("button:visible, a:visible"));
    const nav = page.getByRole("navigation").last();
    await expectNamedVisibleControls(nav.locator("button:visible, a:visible"));

    const composer = page.getByPlaceholder(/Ask Pravnya anything about/);
    await composer.focus();
    // Send is intentionally disabled while the composer is empty, so it is not in the
    // keyboard tab order yet. Type a small probe before asserting the action order.
    await composer.fill("keyboard check");
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveAccessibleName("Send");
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveAccessibleName("Log with a photo or voice note");

    await openTab(page, "Goals");
    await expectNamedVisibleControls(page.locator("button:visible, a:visible"));
    await expect(page.getByRole("button", { name: /Upload IEP|Add a goal/i }).first()).toBeVisible();

    await openTab(page, "Home");
    await page.getByLabel("Log with a photo or voice note").click();
    await expect(page.getByText("What happened?", { exact: true })).toBeVisible();
    await expectNamedVisibleControls(page.locator("button:visible, a:visible"));
    await expect(page.getByRole("button", { name: "Back", exact: true })).toBeVisible();
  });
});
