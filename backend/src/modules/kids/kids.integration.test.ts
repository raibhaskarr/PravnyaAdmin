import assert from "node:assert/strict";
import { after, beforeEach, describe, test } from "node:test";
import { prisma } from "../../config/prisma";
import { disconnectDb, resetDb } from "../../test/db";
import { makeGoal, makeKid, makeParent, makeTaxonomy, makeTenant, makeUser } from "../../test/factories";
import { api, bearer } from "../../test/http";

describe("staff kid endpoints", () => {
  beforeEach(resetDb);
  after(disconnectDb);

  test("tenant admin can delete a kid and its cascaded records while keeping the parent account", async () => {
    const tenant = await makeTenant();
    const family = await makeParent();
    const kid = await makeKid(tenant.id, family.parent.id);
    const taxonomy = await makeTaxonomy();
    const { goal, goalItems } = await makeGoal(kid, taxonomy, { evidence: [{ daysAgo: 1 }] });
    const admin = await makeUser("TENANT_ADMIN", tenant.id);

    const res = await api().delete(`/api/kids/${kid.id}`).set(bearer(admin.token));

    assert.equal(res.status, 204, JSON.stringify(res.body));
    assert.equal(await prisma.kid.findUnique({ where: { id: kid.id } }), null);
    assert.equal(await prisma.goal.findUnique({ where: { id: goal.id } }), null);
    assert.equal(await prisma.goalItem.findUnique({ where: { id: goalItems[0].id } }), null);
    assert.ok(await prisma.parent.findUnique({ where: { id: family.parent.id } }));
    assert.equal((await prisma.auditLog.findFirst({ where: { tenantId: tenant.id, action: "KID_DELETED" } }))?.action, "KID_DELETED");
  });

  test("a tenant admin cannot delete a kid outside their tenant", async () => {
    const tenant = await makeTenant();
    const otherTenant = await makeTenant();
    const kid = await makeKid(otherTenant.id, null);
    const admin = await makeUser("TENANT_ADMIN", tenant.id);

    const res = await api().delete(`/api/kids/${kid.id}`).set(bearer(admin.token));

    assert.equal(res.status, 403);
    assert.ok(await prisma.kid.findUnique({ where: { id: kid.id } }));
  });
});
