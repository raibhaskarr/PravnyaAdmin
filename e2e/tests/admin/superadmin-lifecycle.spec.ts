import { expect, test } from "@playwright/test";
import { ADMIN_APP_URL, SUPERADMIN } from "../../support/env";

test.describe("Superadmin lifecycle and content", () => {
  test("invites and revokes a tenant, reviews status/KYC, and opens content areas", async ({ page }) => {
    test.setTimeout(60_000);
    const suffix = Date.now();
    const inviteEmail = `qa.tenant.${suffix}@test.local`;

    await page.goto(`${ADMIN_APP_URL}/login`);
    await page.getByLabel("Email").fill(SUPERADMIN.email);
    await page.getByLabel("Password").fill(SUPERADMIN.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/tenants$/);

    await test.step("BR-PLAT-001 invite and revoke a tenant", async () => {
      await page.getByRole("button", { name: "Invite a tenant", exact: true }).click();
      const dialog = page.getByRole("dialog");
      await dialog.getByLabel("Business name").fill(`QA Centre ${suffix}`);
      await dialog.getByLabel("Slug (lowercase, hyphens)").fill(`qa-centre-${suffix}`);
      await dialog.getByLabel("Email to invite").fill(inviteEmail);
      await dialog.getByRole("button", { name: "Send invite", exact: true }).click();
      await expect(page.getByText(`Invitation sent to ${inviteEmail}`, { exact: false })).toBeVisible();

      const invitationRow = page.getByRole("row").filter({ hasText: inviteEmail });
      await expect(invitationRow).toBeVisible();
      await invitationRow.getByRole("button", { name: "Revoke", exact: true }).click();
      await expect(invitationRow).toHaveCount(0);
    });

    await test.step("BR-PLAT-002 suspend/reactivate and record tenant KYC", async () => {
      await page.getByRole("link", { name: "Pravnix Labs (demo)", exact: true }).click();
      await expect(page.getByRole("heading", { name: /Pravnix Labs \(demo\)/ })).toBeVisible();
      await page.getByRole("button", { name: "Suspend tenant", exact: true }).click();
      await expect(page.getByText("SUSPENDED", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Reactivate tenant", exact: true }).click();
      await expect(page.getByText("ACTIVE", { exact: true })).toBeVisible();

      await page.getByRole("tab", { name: "KYC", exact: true }).click();
      await page.getByRole("button", { name: "Edit", exact: true }).click();
      const kycStatus = page.locator(".p-dropdown:visible");
      await expect(kycStatus).toHaveCount(1);
      await kycStatus.click();
      await page.getByRole("option", { name: "Verified", exact: true }).click();
      await page.getByLabel("Notes").fill("Synthetic QA verification");
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await expect(page.getByText("VERIFIED", { exact: true })).toBeVisible();

      await page.getByRole("tab", { name: "Activity", exact: true }).click();
      await expect(page.getByText("Status changed", { exact: true })).toBeVisible();
      await expect(page.getByText("KYC status changed", { exact: true })).toBeVisible();
    });

    await test.step("BR-PLAT-003 superadmin can inspect taxonomy and home guides", async () => {
      await page.goto(`${ADMIN_APP_URL}/admin/taxonomy`);
      await expect(page.getByRole("heading", { name: "Canonical Taxonomy", exact: true })).toBeVisible();
      await expect(page.getByRole("heading", { name: /Domains/ })).toBeVisible();
      await page.locator(".taxonomy-col-domains .taxonomy-item-btn").first().click();
      await expect(page.getByRole("heading", { name: /Skills/ })).toBeVisible();

      await page.goto(`${ADMIN_APP_URL}/admin/home-guides`);
      await expect(page.getByRole("heading", { name: "Home activity guides", exact: true })).toBeVisible();
      await expect(page.getByText(/need a review/)).toBeVisible();
    });
  });
});
