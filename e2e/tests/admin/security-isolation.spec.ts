import { expect, test } from "@playwright/test";
import { DEMO_OTHER_TENANT_ADMIN, DEMO_TENANT_ADMIN } from "../../support/env";
import { listStaffKids, loginStaff } from "../../support/api";

test.describe("tenant isolation", () => {
  test("a tenant admin cannot list, read, or mutate another tenant's child", async ({ page, request }) => {
    const own = await loginStaff(request, DEMO_TENANT_ADMIN.email, DEMO_TENANT_ADMIN.password);
    const other = await loginStaff(request, DEMO_OTHER_TENANT_ADMIN.email, DEMO_OTHER_TENANT_ADMIN.password);
    const otherKids = await listStaffKids(request, other.token);
    expect(otherKids).toHaveLength(1);

    const otherKid = otherKids[0];
    const ownKids = await listStaffKids(request, own.token);
    expect(ownKids.map((kid) => kid.id)).not.toContain(otherKid.id);
    expect(ownKids.map((kid) => `${kid.firstName} ${kid.lastName}`)).not.toContain("Other Tenant Kid");

    const auth = { Authorization: `Bearer ${own.token}` };
    const detail = await request.get(`http://localhost:4111/api/kids/${otherKid.id}`, { headers: auth });
    expect(detail.status()).toBe(403);

    const goals = await request.get(`http://localhost:4111/api/goals?kidId=${otherKid.id}`, { headers: auth });
    expect(goals.status()).toBe(403);

    const plan = await request.post("http://localhost:4111/api/iep-plans", {
      headers: auth,
      data: { kidId: otherKid.id, baselineDays: 30, reviewDate: new Date(Date.now() + 91 * 86_400_000).toISOString() }
    });
    expect(plan.status()).toBe(403);

    await page.goto("/login");
    await page.getByLabel("Email").fill(DEMO_TENANT_ADMIN.email);
    await page.getByLabel("Password").fill(DEMO_TENANT_ADMIN.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/tenant\/kids$/);
    await expect(page.getByText("Other Tenant Kid", { exact: true })).toHaveCount(0);
  });
});
