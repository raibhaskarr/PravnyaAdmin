import { prisma } from "../../config/prisma";
import { env } from "../../config/env";
import { pushService } from "../push/push.service";
import { pushwooshService } from "../push/pushwoosh.service";
import { invitationEmailService } from "../therapist-invitations/invitationEmail.service";
import { inIndia, toMinute } from "../visual-schedules/visualSchedules.timing";

// Three jobs, all idempotent (one DB row claims a send, so a cron that fires multiple times in a
// grace window only pings once):
//
//   runTherapySlotReminders(): 10 min before each ScheduleSlot on today's weekday; 15 min grace.
//   runLogNudges():            60-180 min after a slot ended today, if no evidence was logged.
//   runWeeklyDigests():        Monday 8am-11am IST; one email per parent per week.
//
// All use India time (same assumption as [[visualSchedules.timing]]). Future: a per-Parent
// timezone column -- flagged in [[parent-app-feature-backlog]] when we start adding users
// outside IST.

const SLOT_REMIND_BEFORE_MIN = 10;
const SLOT_GRACE_MIN = 15;
const NUDGE_AFTER_MIN = 60;
const NUDGE_WINDOW_MIN = 180;
const DIGEST_HOUR_START = 8; // 8am IST
const DIGEST_HOUR_END = 11;

type IndiaTime = ReturnType<typeof inIndia>;

function ymdToDate(ymd: string): Date {
  // "YYYY-MM-DD" -> a UTC date at midnight. Prisma Date columns don't carry time.
  return new Date(`${ymd}T00:00:00.000Z`);
}

// --- Therapy slot reminders -------------------------------------------------

export async function runTherapySlotReminders(now = new Date()) {
  const t = inIndia(now);
  const nowMin = t.minute;
  // Slots that start within the next REMIND_BEFORE minutes, or started up to GRACE ago.
  const slots = await prisma.scheduleSlot.findMany({
    where: {
      dayOfWeek: t.weekday,
      kid: { parent: { OR: [{ pushSubscriptions: { some: {} } }, { pushDevices: { some: {} } }], notifyTherapySlots: true } }
    },
    select: {
      id: true,
      label: true,
      startTime: true,
      kidId: true,
      kid: { select: { firstName: true, parentId: true } }
    }
  });
  let sent = 0;
  for (const s of slots) {
    if (!s.kid.parentId) continue;
    const start = toMinute(s.startTime);
    const minsUntil = start - nowMin;
    if (minsUntil > SLOT_REMIND_BEFORE_MIN || minsUntil < -SLOT_GRACE_MIN) continue;
    try {
      await prisma.scheduleSlotReminder.create({ data: { slotId: s.id, forDate: ymdToDate(t.date) } });
    } catch {
      continue;
    }
    sent += await pushService.sendToParent(s.kid.parentId, {
      title: `${s.label} in ${Math.max(0, minsUntil)} min`,
      body: `${s.kid.firstName}'s ${s.label.toLowerCase()} starts at ${formatHHMM(s.startTime)}`,
      url: `/?kid=${s.kidId}&tab=profile`,
      tag: `slot-${s.id}`
    });
  }
  return { checked: slots.length, sent };
}

function formatHHMM(hhmm: string): string {
  const [h, m] = [Number(hhmm.slice(0, 2)), Number(hhmm.slice(3, 5))];
  const hour12 = ((h + 11) % 12) + 1;
  const suffix = h < 12 ? "AM" : "PM";
  return `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}

// --- Daily "did you log it?" nudges -----------------------------------------

export async function runLogNudges(now = new Date()) {
  const t = inIndia(now);
  const nowMin = t.minute;
  // Find kids whose parent has push + opt-in, who had a slot today that ended between NUDGE_AFTER
  // and NUDGE_WINDOW ago (an hour after the slot: window is still useful; six hours later it's
  // too late to be helpful). Each kid gets at most one nudge per day, and only if NOTHING was
  // logged for them today.
  const kids = await prisma.kid.findMany({
    where: {
      parent: { OR: [{ pushSubscriptions: { some: {} } }, { pushDevices: { some: {} } }], notifyLogNudge: true },
      scheduleSlots: { some: { dayOfWeek: t.weekday } }
    },
    select: {
      id: true,
      firstName: true,
      parentId: true,
      scheduleSlots: { where: { dayOfWeek: t.weekday }, select: { label: true, startTime: true } }
    }
  });
  const todayStart = startOfIndiaDayUtc(now);
  const tomorrowStart = new Date(todayStart.getTime() + 86_400_000);
  let sent = 0;
  for (const k of kids) {
    if (!k.parentId) continue;
    // A slot whose end (= start + 60 min, assumed session length) was 60-180 min ago.
    const eligibleSlot = k.scheduleSlots.find((s) => {
      const endedMinsAgo = nowMin - (toMinute(s.startTime) + 60);
      return endedMinsAgo >= NUDGE_AFTER_MIN && endedMinsAgo <= NUDGE_WINDOW_MIN;
    });
    if (!eligibleSlot) continue;
    const anyLog = await prisma.goalItemEvidence.findFirst({
      where: { goalItem: { goal: { kidId: k.id } }, logDate: { gte: todayStart, lt: tomorrowStart } },
      select: { id: true }
    });
    if (anyLog) continue;
    try {
      await prisma.dailyLogNudge.create({ data: { kidId: k.id, forDate: ymdToDate(t.date) } });
    } catch {
      continue;
    }
    sent += await pushService.sendToParent(k.parentId, {
      title: `Log today's ${eligibleSlot.label.toLowerCase()}`,
      body: `A few words on how it went helps ${k.firstName}'s team.`,
      url: `/?kid=${k.id}&tab=home&log=1`,
      tag: `nudge-${k.id}-${t.date}`
    });
  }
  return { checked: kids.length, sent };
}

function startOfIndiaDayUtc(now: Date): Date {
  // India is UTC+5:30 with no DST. The UTC instant for "today 00:00 IST".
  const t = inIndia(now);
  const [y, m, d] = t.date.split("-").map(Number);
  // IST midnight = (y-m-d) 00:00 +05:30 => UTC (y-m-d-1) 18:30
  return new Date(Date.UTC(y, m - 1, d, -5, -30));
}

// --- Weekly digest ----------------------------------------------------------

export async function runWeeklyDigests(now = new Date()) {
  const t = inIndia(now);
  const [hours] = t.minute === 0 ? [0] : [Math.floor(t.minute / 60)];
  // Only on Monday, between the chosen window (so the hourly cron can safely retry the day).
  if (t.weekday !== "Mon") return { checked: 0, sent: 0 };
  if (hours < DIGEST_HOUR_START || hours >= DIGEST_HOUR_END) return { checked: 0, sent: 0 };

  const weekStart = ymdToDate(t.date);
  const weekStartUtc = startOfIndiaDayUtc(now);
  const prevWeekStart = new Date(weekStartUtc.getTime() - 7 * 86_400_000);

  const parents = await prisma.parent.findMany({
    where: {
      notifyWeeklyDigest: true,
      scheduledPurgeAt: null,
      // At least one kid.
      kids: { some: {} }
    },
    select: {
      id: true,
      email: true,
      displayName: true,
      kids: {
        select: {
          id: true,
          firstName: true,
          scheduleSlots: { select: { label: true, dayOfWeek: true, startTime: true } }
        }
      }
    }
  });
  let sent = 0;
  for (const p of parents) {
    try {
      await prisma.weeklyDigestSent.create({ data: { parentId: p.id, weekStart } });
    } catch {
      continue;
    }
    const content = await buildDigest(p, prevWeekStart, weekStartUtc);
    if (!content) continue;
    await invitationEmailService.sendParentAccountNotice({
      to: p.email,
      subject: `This week with ${content.kidNames}`,
      text: content.text
    });
    sent++;
  }
  return { checked: parents.length, sent };
}

async function buildDigest(
  parent: { id: string; displayName: string | null; kids: { id: string; firstName: string; scheduleSlots: { label: string; dayOfWeek: string; startTime: string }[] }[] },
  prevStart: Date,
  thisStart: Date
): Promise<{ kidNames: string; text: string } | null> {
  const kidIds = parent.kids.map((k) => k.id);
  if (!kidIds.length) return null;
  const evidence = await prisma.goalItemEvidence.groupBy({
    by: ["goalItemId"],
    where: {
      goalItem: { goal: { kidId: { in: kidIds } } },
      logDate: { gte: prevStart, lt: thisStart }
    },
    _count: { _all: true }
  });
  const totalEntries = evidence.reduce((n, e) => n + e._count._all, 0);
  const unread = await prisma.progressUpdate.count({ where: { kidId: { in: kidIds }, readAt: null } });

  const kidNames = parent.kids.map((k) => k.firstName).join(" and ");
  const name = parent.displayName?.split(" ")[0] ?? "there";
  const slotLines = parent.kids
    .flatMap((k) => k.scheduleSlots.map((s: { label: string; dayOfWeek: string; startTime: string }) => `  ${k.firstName}: ${s.label}, ${s.dayOfWeek} at ${formatHHMM(s.startTime)}`))
    .slice(0, 8);

  const lines = [
    `Hi ${name},`,
    "",
    totalEntries === 0
      ? `Nothing was logged for ${kidNames} this week. A line or two of what you noticed makes a real difference to their team.`
      : `${totalEntries} entr${totalEntries === 1 ? "y" : "ies"} logged for ${kidNames} this week. Nice.`,
    "",
    unread > 0 ? `You have ${unread} update${unread === 1 ? "" : "s"} from your care team waiting in the app.` : "",
    slotLines.length ? "This week's schedule:" : "",
    ...slotLines,
    "",
    `Open the app: ${env.PARENT_APP_URL}`,
    "",
    "-- Pravnya"
  ].filter((l, i, arr) => !(l === "" && arr[i - 1] === ""));

  return { kidNames, text: lines.join("\n") };
}

// --- Scheduler --------------------------------------------------------------

let slotTimer: NodeJS.Timeout | null = null;
let nudgeTimer: NodeJS.Timeout | null = null;
let digestTimer: NodeJS.Timeout | null = null;

export function startReminderJobs() {
  if (env.NODE_ENV === "test") return;
  const pushReady = Boolean(pushService.publicKey() || pushwooshService.configured());
  if (!slotTimer && env.THERAPY_SLOT_REMINDERS_ENABLED && pushReady) {
    const run = () => void runTherapySlotReminders().catch((e) => console.error("[slot reminders]", e instanceof Error ? e.message : e));
    slotTimer = setInterval(run, 5 * 60_000);
    slotTimer.unref();
  }
  if (!nudgeTimer && env.LOG_NUDGE_ENABLED && pushReady) {
    const run = () => void runLogNudges().catch((e) => console.error("[log nudges]", e instanceof Error ? e.message : e));
    // Hourly: the eligibility window is 60-180 min so one check per hour is enough.
    nudgeTimer = setInterval(run, 60 * 60_000);
    nudgeTimer.unref();
  }
  if (!digestTimer && env.WEEKLY_DIGEST_ENABLED) {
    const run = () => void runWeeklyDigests().catch((e) => console.error("[weekly digest]", e instanceof Error ? e.message : e));
    digestTimer = setInterval(run, 60 * 60_000);
    digestTimer.unref();
  }
}

// Exposed for integration tests that want to run the job without the cron.
export const _testHelpers = { startOfIndiaDayUtc, buildDigest };
export type _IndiaTime = IndiaTime;
