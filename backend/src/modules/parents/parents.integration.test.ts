import assert from "node:assert/strict";
import { after, beforeEach, describe, test } from "node:test";
import { prisma } from "../../config/prisma";
import { disconnectDb, resetDb } from "../../test/db";
import { linkTherapist, makeKid, makeParent, makeTenant, makeTherapist, makeUser } from "../../test/factories";
import { api, bearer } from "../../test/http";

describe("staff parent endpoints", () => {
  beforeEach(resetDb);
  after(disconnectDb);

  test("parent detail includes therapist assignments without exposing parent credentials", async () => {
    const tenant = await makeTenant({ name: "Sunrise Centre" });
    const family = await makeParent({ name: "Maya" });
    const kid = await makeKid(tenant.id, family.parent.id, { firstName: "Aarav" });
    const assigned = await makeTherapist(tenant.id);
    await linkTherapist(kid.id, assigned.therapist.id);
    const admin = await makeUser("TENANT_ADMIN", tenant.id);

    const detail = await api().get(`/api/parents/${family.parent.id}`).set(bearer(admin.token));

    assert.equal(detail.status, 200, JSON.stringify(detail.body));
    assert.deepEqual(Object.keys(detail.body.parent).sort(), ["addressLine1", "city", "email", "fatherName", "id", "mobile", "motherName"]);
    assert.equal("passwordHash" in detail.body.parent, false);
    assert.equal(detail.body.kids[0].therapists[0].therapist.id, assigned.therapist.id);
    assert.equal(detail.body.kids[0].therapists[0].therapist.name, assigned.therapist.name);
  });

  test("parent list also returns only the staff-safe projection", async () => {
    const tenant = await makeTenant();
    const family = await makeParent();
    await makeKid(tenant.id, family.parent.id);
    const admin = await makeUser("TENANT_ADMIN", tenant.id);

    const list = await api().get("/api/parents").set(bearer(admin.token));

    assert.equal(list.status, 200);
    assert.deepEqual(Object.keys(list.body[0]).sort(), ["addressLine1", "city", "email", "fatherName", "id", "kidCount", "mobile", "motherName"]);
    assert.equal("passwordHash" in list.body[0], false);
  });

  test("tenant admin can delete a parent account without deleting the centre's child records", async () => {
    const tenant = await makeTenant();
    const family = await makeParent({ name: "Delete Me" });
    const kid = await makeKid(tenant.id, family.parent.id);
    const admin = await makeUser("TENANT_ADMIN", tenant.id);

    const res = await api().delete(`/api/parents/${family.parent.id}`).set(bearer(admin.token));

    assert.equal(res.status, 204, JSON.stringify(res.body));
    assert.equal(await prisma.parent.findUnique({ where: { id: family.parent.id } }), null);
    assert.deepEqual(await prisma.kid.findUnique({ where: { id: kid.id }, select: { parentId: true } }), { parentId: null });
    assert.equal((await prisma.auditLog.findFirst({ where: { tenantId: tenant.id, action: "PARENT_DELETED" } }))?.action, "PARENT_DELETED");
  });

  test("tenant admin cannot delete a parent shared with another centre", async () => {
    const tenant = await makeTenant();
    const otherTenant = await makeTenant();
    const family = await makeParent();
    await makeKid(tenant.id, family.parent.id);
    await makeKid(otherTenant.id, family.parent.id);
    const admin = await makeUser("TENANT_ADMIN", tenant.id);

    const res = await api().delete(`/api/parents/${family.parent.id}`).set(bearer(admin.token));

    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, "PARENT_SHARED_WITH_ANOTHER_TENANT");
    assert.ok(await prisma.parent.findUnique({ where: { id: family.parent.id } }));
  });
});
