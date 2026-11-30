import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, beforeEach, describe, test } from "node:test";
import { prisma } from "../../config/prisma";
import { linkTherapist, makeKid, makeParent, makeTenant, makeTherapist, makeUser } from "../../test/factories";
import { disconnectDb, resetDb } from "../../test/db";
import { api, bearer, expectParentAuthRequired } from "../../test/http";

async function world() {
  const tenant = await makeTenant();
  const a = await makeParent({ name: "Parent A" });
  const b = await makeParent({ name: "Parent B" });
  const kidA = await makeKid(tenant.id, a.parent.id, { firstName: "Alex" });
  const kidB = await makeKid(tenant.id, b.parent.id, { firstName: "Blake" });
  const t1 = await makeTherapist(tenant.id);
  const t2 = await makeTherapist(tenant.id);
  const tStranger = await makeTherapist(tenant.id);
  await linkTherapist(kidA.id, t1.therapist.id);
  await linkTherapist(kidA.id, t2.therapist.id);
  await linkTherapist(kidB.id, tStranger.therapist.id);
  const admin = await makeUser("TENANT_ADMIN", tenant.id);
  return { tenant, a, b, kidA, kidB, t1, t2, tStranger, admin };
}

const parentPath = (kidId: string) => `/api/parent-kids/${kidId}/therapist-questions`;
const staffPath = (kidId: string) => `/api/kids/${kidId}/therapist-questions`;

describe("therapist questions", () => {
  beforeEach(resetDb);
  after(disconnectDb);

  describe("parent side", () => {
    test("create -> list; routed to the chosen Care Team therapist; context is kept", async () => {
      const w = await world();
      const res = await api()
        .post(parentPath(w.kidA.id))
        .set(bearer(w.a.token))
        .send({ text: "Is this stimming or a tic?", context: "You could watch for pattern...", therapistId: w.t1.therapist.id });
      assert.equal(res.status, 201);
      assert.equal(res.body.text, "Is this stimming or a tic?");
      assert.equal(res.body.context, "You could watch for pattern...");
      assert.deepEqual(res.body.therapist, { id: w.t1.therapist.id, name: w.t1.therapist.name });
      assert.equal(res.body.resolvedAt, null);

      const list = await api().get(parentPath(w.kidA.id)).set(bearer(w.a.token));
      assert.equal(list.status, 200);
      assert.equal(list.body.length, 1);
    });

    test("400 when routing to a therapist that isn't on this kid's care team", async () => {
      const w = await world();
      const res = await api()
        .post(parentPath(w.kidA.id))
        .set(bearer(w.a.token))
        .send({ text: "x".repeat(10), therapistId: w.tStranger.therapist.id });
      assert.equal(res.status, 400);
      assert.equal(res.body.error.code, "THERAPIST_NOT_LINKED");
      assert.equal(await prisma.therapistQuestion.count(), 0);
    });

    test("another family's kidId -> 404; nothing written", async () => {
      const w = await world();
      const res = await api()
        .post(parentPath(w.kidB.id))
        .set(bearer(w.a.token))
        .send({ text: "aaaa", therapistId: w.t1.therapist.id });
      assert.equal(res.status, 404);
      assert.equal(await prisma.therapistQuestion.count(), 0);
    });

    test("parent can delete their own unresolved question; can't delete after resolve", async () => {
      const w = await world();
      const created = await api().post(parentPath(w.kidA.id)).set(bearer(w.a.token)).send({ text: "ask me", therapistId: w.t1.therapist.id });
      const id = created.body.id;

      const del = await api().delete(`${parentPath(w.kidA.id)}/${id}`).set(bearer(w.a.token));
      assert.equal(del.status, 204);
      assert.equal(await prisma.therapistQuestion.count(), 0);

      // Create again, mark resolved as the staff, then delete attempt should 400.
      const again = await api().post(parentPath(w.kidA.id)).set(bearer(w.a.token)).send({ text: "and again", therapistId: w.t1.therapist.id });
      await api().post(`${staffPath(w.kidA.id)}/${again.body.id}/resolve`).set(bearer(w.admin.token));
      const second = await api().delete(`${parentPath(w.kidA.id)}/${again.body.id}`).set(bearer(w.a.token));
      assert.equal(second.status, 400);
      assert.equal(second.body.error.code, "ALREADY_RESOLVED");
    });

    test("another parent's question -> 404 on delete", async () => {
      const w = await world();
      const q = await api().post(parentPath(w.kidA.id)).set(bearer(w.a.token)).send({ text: "mine", therapistId: w.t1.therapist.id });
      // Parent B tries to delete A's question via A's kidId (which B doesn't own) -> 404 via kid gate
      assert.equal((await api().delete(`${parentPath(w.kidA.id)}/${q.body.id}`).set(bearer(w.b.token))).status, 404);
    });

    const bad: [string, object][] = [
      ["missing text", { therapistId: randomUUID() }],
      ["text too short", { text: "a", therapistId: randomUUID() }],
      ["text too long", { text: "x".repeat(1001), therapistId: randomUUID() }],
      ["non-uuid therapistId", { text: "aaa", therapistId: "not-a-uuid" }],
      ["context too long", { text: "aaa", therapistId: randomUUID(), context: "x".repeat(2001) }]
    ];
    for (const [name, body] of bad) {
      test(`400 for ${name}`, async () => {
        const w = await world();
        const res = await api().post(parentPath(w.kidA.id)).set(bearer(w.a.token)).send(body);
        assert.equal(res.status, 400);
      });
    }

    test("401 without a parent token", async () => {
      const w = await world();
      await expectParentAuthRequired("get", parentPath(w.kidA.id), w.admin.token);
      await expectParentAuthRequired("post", parentPath(w.kidA.id), w.admin.token, { text: "aaa", therapistId: w.t1.therapist.id });
    });
  });

  describe("staff side", () => {
    test("admin sees the question on the kid's panel and can resolve + reopen", async () => {
      const w = await world();
      const created = await api().post(parentPath(w.kidA.id)).set(bearer(w.a.token)).send({ text: "look at this", therapistId: w.t1.therapist.id });

      const list = await api().get(staffPath(w.kidA.id)).set(bearer(w.admin.token));
      assert.equal(list.status, 200);
      assert.equal(list.body.length, 1);
      assert.equal(list.body[0].text, "look at this");

      const resolve = await api().post(`${staffPath(w.kidA.id)}/${created.body.id}/resolve`).set(bearer(w.admin.token));
      assert.equal(resolve.status, 200);
      assert.ok(resolve.body.resolvedAt, "resolvedAt is set");
      assert.deepEqual(resolve.body.resolvedBy, { id: w.admin.user.id, name: w.admin.user.name });

      const reopen = await api().post(`${staffPath(w.kidA.id)}/${created.body.id}/reopen`).set(bearer(w.admin.token));
      assert.equal(reopen.status, 200);
      assert.equal(reopen.body.resolvedAt, null);
      assert.equal(reopen.body.resolvedBy, null);
    });

    test("the therapist the question is routed to can see it; a therapist unlinked from the kid can't", async () => {
      const w = await world();
      await api().post(parentPath(w.kidA.id)).set(bearer(w.a.token)).send({ text: "routed to t1", therapistId: w.t1.therapist.id });

      const mine = await api().get(staffPath(w.kidA.id)).set(bearer(w.t1.token));
      assert.equal(mine.status, 200);
      assert.equal(mine.body.length, 1);

      // The stranger therapist (linked to kidB only) can't even reach this kid's staff endpoint.
      const theirs = await api().get(staffPath(w.kidA.id)).set(bearer(w.tStranger.token));
      assert.equal(theirs.status, 403);
    });

    test("VIEWER is blocked (same convention as other mutation endpoints)", async () => {
      const w = await world();
      await api().post(parentPath(w.kidA.id)).set(bearer(w.a.token)).send({ text: "look at this", therapistId: w.t1.therapist.id });
      const viewer = await makeUser("VIEWER", w.tenant.id);
      assert.equal((await api().get(staffPath(w.kidA.id)).set(bearer(viewer.token))).status, 403);
    });
  });
});
