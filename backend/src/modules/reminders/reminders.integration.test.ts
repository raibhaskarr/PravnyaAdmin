import assert from "node:assert/strict";
import { after, beforeEach, describe, test } from "node:test";
import { prisma } from "../../config/prisma";
import { testPushOutbox } from "../push/push.service";
import { testOutbox } from "../therapist-invitations/invitationEmail.service";
import { makeKid, makeParent, makeTenant } from "../../test/factories";
import { disconnectDb, resetDb } from "../../test/db";
import { runLogNudges, runTherapySlotReminders, runWeeklyDigests } from "./reminders";

// Times are all in UTC in the test fixtures, but reminders.ts interprets "now" through
// inIndia() -- so these fixtures pin clock-of-the-day cases precisely.
//
//   2026-11-30 (Mon) 02:30 UTC = 08:00 IST
//   2026-11-30 (Mon) 10:00 UTC = 15:30 IST
//   2026-12-02 (Wed) 10:30 UTC = 16:00 IST

const MON_8_IST = new Date("2026-11-30T02:30:00.000Z");
const MON_3_30_IST = new Date("2026-11-30T10:00:00.000Z");
const WED_4_IST = new Date("2026-12-02T10:30:00.000Z");
const WED_5_IST = new Date("2026-12-02T11:30:00.000Z"); // 60 min after the 4pm slot
const WED_3_50_IST = new Date("2026-12-02T10:20:00.000Z"); // 10 min before the 4pm slot

async function world() {
  const tenant = await makeTenant();
  const { parent } = await makeParent({ name: "Parent A" });
  const kid = await makeKid(tenant.id, parent.id, { firstName: "Kabir" });
  // Push subscriptions aren't actually sent in test -- push.service.ts routes to testPushOutbox
  // when NODE_ENV === "test". The job's eligibility filter does need SOMETHING in the join
  // though, so add a VAPID row (the shape is cheaper than minting a Pushwoosh hwid).
  await prisma.pushSubscription.create({ data: { parentId: parent.id, endpoint: `https://fcm.googleapis.com/${parent.id}`, p256dh: "k", auth: "a" } });
  return { tenant, parent, kid };
}

describe("therapy-slot reminders", () => {
  beforeEach(async () => {
    await resetDb();
    testPushOutbox.length = 0;
  });
  after(disconnectDb);

  test("fires 10 min before a slot on the right weekday, and is idempotent", async () => {
    const w = await world();
    await prisma.scheduleSlot.create({ data: { kidId: w.kid.id, label: "Speech therapy", dayOfWeek: "Wed", startTime: "16:00" } });

    const first = await runTherapySlotReminders(WED_3_50_IST);
    assert.equal(first.sent, 1);
    assert.equal(testPushOutbox.length, 1);
    assert.match(testPushOutbox[0].message.title, /Speech therapy in \d+ min/);

    // Second run in the same grace window: claim row already exists, no second push.
    const second = await runTherapySlotReminders(WED_3_50_IST);
    assert.equal(second.sent, 0);
    assert.equal(testPushOutbox.length, 1);
  });

  test("skips when the parent turned the toggle off", async () => {
    const w = await world();
    await prisma.parent.update({ where: { id: w.parent.id }, data: { notifyTherapySlots: false } });
    await prisma.scheduleSlot.create({ data: { kidId: w.kid.id, label: "Speech therapy", dayOfWeek: "Wed", startTime: "16:00" } });

    const res = await runTherapySlotReminders(WED_3_50_IST);
    assert.equal(res.sent, 0);
    assert.equal(testPushOutbox.length, 0);
  });

  test("skips a slot whose start is already past the grace window", async () => {
    const w = await world();
    await prisma.scheduleSlot.create({ data: { kidId: w.kid.id, label: "Speech therapy", dayOfWeek: "Wed", startTime: "16:00" } });

    // 5pm IST is 60 min after start, past the 15-min grace.
    const res = await runTherapySlotReminders(WED_5_IST);
    assert.equal(res.sent, 0);
  });

  test("doesn't send on another weekday", async () => {
    const w = await world();
    await prisma.scheduleSlot.create({ data: { kidId: w.kid.id, label: "Speech therapy", dayOfWeek: "Wed", startTime: "16:00" } });

    const res = await runTherapySlotReminders(MON_3_30_IST);
    assert.equal(res.sent, 0);
  });
});

describe("daily log-it nudges", () => {
  beforeEach(async () => {
    await resetDb();
    testPushOutbox.length = 0;
  });
  after(disconnectDb);

  async function withGoal() {
    const w = await world();
    // A goal + item so we can log evidence against it.
    const discipline = await prisma.canonicalDiscipline.create({ data: { key: `d-${Date.now()}`, name: "SLP" } });
    const domain = await prisma.canonicalDomain.create({ data: { key: `dm-${Date.now()}`, name: "Expressive" } });
    const skill = await prisma.canonicalSkill.create({ data: { key: `s-${Date.now()}`, name: "Labels", domainId: domain.id, defaultDisciplineId: discipline.id, supportsItems: true } });
    const goal = await prisma.goal.create({ data: { kidId: w.kid.id, tenantId: w.tenant.id, title: "G", canonicalSkillId: skill.id, disciplineId: discipline.id, modality: "VERBAL" } });
    const item = await prisma.goalItem.create({ data: { goalId: goal.id } });
    return { ...w, goal, item };
  }

  test("fires when a slot ended 60+ min ago and nothing was logged today", async () => {
    const w = await withGoal();
    // 4pm slot; slot ends 5pm. 6pm IST is 60 min after end.
    await prisma.scheduleSlot.create({ data: { kidId: w.kid.id, label: "Speech therapy", dayOfWeek: "Wed", startTime: "16:00" } });
    const sixPm = new Date("2026-12-02T12:30:00.000Z");

    const res = await runLogNudges(sixPm);
    assert.equal(res.sent, 1);
    assert.equal(testPushOutbox.length, 1);
    assert.match(testPushOutbox[0].message.title, /Log today's speech therapy/);
  });

  test("doesn't fire if an entry was already logged today", async () => {
    const w = await withGoal();
    await prisma.scheduleSlot.create({ data: { kidId: w.kid.id, label: "Speech therapy", dayOfWeek: "Wed", startTime: "16:00" } });
    const sixPm = new Date("2026-12-02T12:30:00.000Z");
    // logDate inside today IST.
    await prisma.goalItemEvidence.create({
      data: { goalItemId: w.item.id, logDate: new Date("2026-12-02T05:30:00.000Z"), outcome: "CORRECT", supportLevel: "INDEPENDENT" }
    });

    const res = await runLogNudges(sixPm);
    assert.equal(res.sent, 0);
  });

  test("is idempotent -- a second run the same day doesn't re-nudge", async () => {
    const w = await withGoal();
    await prisma.scheduleSlot.create({ data: { kidId: w.kid.id, label: "Speech therapy", dayOfWeek: "Wed", startTime: "16:00" } });
    const sixPm = new Date("2026-12-02T12:30:00.000Z");

    await runLogNudges(sixPm);
    const second = await runLogNudges(sixPm);
    assert.equal(second.sent, 0);
    assert.equal(testPushOutbox.length, 1);
  });

  test("skips when the parent turned the nudge off", async () => {
    const w = await withGoal();
    await prisma.parent.update({ where: { id: w.parent.id }, data: { notifyLogNudge: false } });
    await prisma.scheduleSlot.create({ data: { kidId: w.kid.id, label: "Speech therapy", dayOfWeek: "Wed", startTime: "16:00" } });
    const sixPm = new Date("2026-12-02T12:30:00.000Z");
    const res = await runLogNudges(sixPm);
    assert.equal(res.sent, 0);
  });
});

describe("weekly digest emails", () => {
  beforeEach(async () => {
    await resetDb();
    testOutbox.length = 0;
  });
  after(disconnectDb);

  test("sends on Monday 8-11am IST, once per week", async () => {
    const w = await world();
    await prisma.scheduleSlot.create({ data: { kidId: w.kid.id, label: "Speech therapy", dayOfWeek: "Wed", startTime: "16:00" } });

    const first = await runWeeklyDigests(MON_8_IST);
    assert.equal(first.sent, 1);
    assert.equal(testOutbox.length, 1);
    assert.match(testOutbox[0].text, /This week's schedule:/);
    assert.match(testOutbox[0].text, /Speech therapy, Wed/);

    // Second pass same day: claim row blocks it.
    const second = await runWeeklyDigests(MON_8_IST);
    assert.equal(second.sent, 0);
    assert.equal(testOutbox.length, 1);
  });

  test("skips outside the Monday window", async () => {
    await world();
    const res = await runWeeklyDigests(WED_4_IST);
    assert.equal(res.sent, 0);
  });

  test("respects the parent's opt-out", async () => {
    const w = await world();
    await prisma.parent.update({ where: { id: w.parent.id }, data: { notifyWeeklyDigest: false } });
    const res = await runWeeklyDigests(MON_8_IST);
    assert.equal(res.sent, 0);
  });
});
