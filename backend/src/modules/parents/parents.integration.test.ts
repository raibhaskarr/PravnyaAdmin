import assert from "node:assert/strict";
import { after, beforeEach, describe, test } from "node:test";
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
});
