import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { UpdateCard, UpdatesView } from "../updates/Updates";
import { IepPlanCard, IepPlansView } from "../iep/IepPlans";
import { AccountSection, DeletionBanner, NotificationsCard } from "../account/Account";
import { ChildrenSection } from "../account/Children";
import { SessionRunner } from "../sessions/SessionRunner";
import { TodaysSessionCard } from "../sessions/Sessions";
import { TodaysSchedulesCard, VisualScheduleView } from "../schedules/VisualSchedules";
import { ScheduleEditor, ScheduleMaker } from "../schedules/ScheduleMaker";
import { refreshPush } from "../schedules/push";
import { AacTalk } from "../aac/AacTalk";
import { AacWeeklyCard } from "../aac/AacWeeklyCard";
import { AacEdit } from "../aac/AacEdit";
import { AacSetup } from "../aac/AacSetup";
import { loadBoardOffline, saveBoardOffline } from "../aac/shared";
import { api, ApiError, type CompanionMessage, type Goal, type HomeSessionSummary, type IepPlan, type VisualSchedule, type AacBoard, type ParentProfile, type ProgressUpdate, type ScheduleSlot } from "../api/client";
import mark from "../brand/mark.svg";
import { Activities } from "../activities/Activities";
import { Goals } from "../goals/Goals";
import { IepUpload } from "../goals/IepUpload";
import { Growth } from "../growth/Growth";
import { GrowthV2 } from "../growth/GrowthV2";
import { LogSession } from "../log/LogSession";
import { Profile } from "../profile/Profile";
import { useLanguage } from "../i18n/context";
import { buildFeed, FeedCard } from "./feed";
import { computeNudge, NudgeCard } from "./nudges";
import { SaveForTherapistModal } from "../companion/SaveForTherapist";
import { computeOpener, OpenerCard } from "./opener";
import { FirstUseCard } from "./FirstUseCard";

type Kid = NonNullable<ParentProfile["kids"]>[number];
type View = "home" | "goals" | "growth" | "growthV2" | "activities" | "logSession" | "profile" | "iepUpload" | "updates" | "iepPlans" | "session" | "visualSchedule" | "makeSchedule" | "editSchedule" | "aac" | "aacEdit" | "aacSetup";

import type { TranslationKey } from "../i18n/en";

const TABS = [
  { id: "home" as const, labelKey: "nav.home" as TranslationKey, icon: "🏠", enabled: true },
  { id: "growth" as const, labelKey: "nav.growth" as TranslationKey, icon: "📈", enabled: true },
  { id: "activities" as const, labelKey: "nav.activities" as TranslationKey, icon: "🧩", enabled: true },
  { id: "goals" as const, labelKey: "nav.goals" as TranslationKey, icon: "🎯", enabled: true },
  { id: "profile" as const, labelKey: "nav.profile" as TranslationKey, icon: "🗂️", enabled: true }
];

function TabIcon({ tab }: { tab: (typeof TABS)[number] }) {
  return (
    <span className={`text-lg ${tab.enabled ? "" : "opacity-40"}`} aria-hidden="true">
      {tab.icon}
    </span>
  );
}

function NavLabel({ tab, active }: { tab: (typeof TABS)[number]; active: boolean }) {
  const { t } = useLanguage();
  return (
    <span
      className={`text-xs ${
        active ? "font-semibold text-[var(--pv-green-700)]" : tab.enabled ? "font-medium text-[var(--pv-ink-soft)]" : "font-medium text-[var(--pv-ink-faint)]"
      }`}
    >
      {t(tab.labelKey)}
      {!tab.enabled ? " · Soon" : ""}
    </span>
  );
}

// Only rendered when there's more than one kid -- the common case (one kid) keeps the header
// exactly as it was, a plain name with no affordance implying there's anything to switch between.
function KidSwitcher({
  kids,
  selectedKidId,
  onSelect
}: {
  kids: { id: string; firstName: string }[];
  selectedKidId: string;
  onSelect: (kidId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = kids.find((k) => k.id === selectedKidId) ?? kids[0];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 text-[1.05rem] font-semibold text-[var(--pv-ink)]"
      >
        {selected.firstName}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={`transition ${open ? "rotate-180" : ""}`}>
          <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open ? (
        <>
          <button type="button" aria-hidden="true" tabIndex={-1} onClick={() => setOpen(false)} className="fixed inset-0 z-10 cursor-default" />
          <div className="absolute left-0 top-full z-20 mt-1.5 min-w-[9rem] overflow-hidden rounded-xl border border-[var(--pv-border)] bg-[var(--pv-surface)] py-1 shadow-md">
            {kids.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => {
                  onSelect(k.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-[0.92rem] ${
                  k.id === selected.id ? "font-semibold text-[var(--pv-green-700)]" : "text-[var(--pv-ink)] hover:bg-[var(--pv-bg)]"
                }`}
              >
                {k.firstName}
                {k.id === selected.id ? <span aria-hidden="true">✓</span> : null}
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

function ChildContextBar({
  kid,
  kids,
  onSelect,
  children
}: {
  kid: Kid;
  kids: Kid[];
  onSelect: (kidId: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between border-b border-[var(--pv-border)] bg-[var(--pv-surface)] px-5 py-2.5 md:px-6">
      {kids.length > 1 ? <KidSwitcher kids={kids} selectedKidId={kid.id} onSelect={onSelect} /> : <p className="text-[0.98rem] font-semibold text-[var(--pv-ink)]">{kid.firstName}</p>}
      <span className="text-xs text-[var(--pv-ink-faint)]">{children}</span>
    </div>
  );
}

// A real back-and-forth, not another digest card -- the parent's own messages get a distinct
// right-aligned style so a genuine conversation reads clearly top-to-bottom, same visual grammar
// as any messaging app. Assistant replies reuse the same 🤖 Pravnya card look as everything else
// on Home (feed items, the nudge) rather than inventing a third style.
function ThreadMessage({ message, previousParentText, onSaveForTherapist }: { message: CompanionMessage; previousParentText?: string; onSaveForTherapist?: (question: string, context: string) => void }) {
  const { t } = useLanguage();
  if (message.role === "PARENT") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-[var(--pv-green-700)] px-4 py-2.5 text-[0.95rem] text-white">{message.content}</div>
      </div>
    );
  }
  return (
    <div className="rounded-2xl bg-[var(--pv-surface)] px-4 py-3">
      <div className="mb-1 flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--pv-green-100)] text-sm">🤖</span>
        <span className="text-sm font-medium text-[var(--pv-ink-faint)]">{t("nudges.pravnya")}</span>
      </div>
      <p className="text-[0.98rem] leading-relaxed text-[var(--pv-ink)]">{message.content}</p>
      {previousParentText && onSaveForTherapist ? (
        <button
          type="button"
          onClick={() => onSaveForTherapist(previousParentText, message.content)}
          className="mt-2 text-xs font-semibold text-[var(--pv-green-700)] hover:underline"
        >
          {t("home.saveForTherapist")}
        </button>
      ) : null}
    </div>
  );
}

export function Home({ token, onSessionExpired, onSignOut, initialView = "home" }: { token: string; onSessionExpired: () => void; onSignOut: () => void; initialView?: "home" | "profile" }) {
  const { t, setLang } = useLanguage();
  const [profile, setProfile] = useState<ParentProfile | null>(null);
  const [error, setError] = useState("");
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [dismissedFirstUse, setDismissedFirstUse] = useState<Set<string>>(new Set());
  const [view, setView] = useState<View>(initialView);
  // Null until the parent actively picks one -- falls back to the first kid below, same as before
  // a switcher existed, so a one-kid account (the common case) behaves exactly as it always did.
  const [selectedKidId, setSelectedKidId] = useState<string | null>(null);
  // Drives the feed below -- same Goal[] shape Growth/Goals/Activities each already fetch
  // independently; Home needs its own copy since it renders a digest of all three at once.
  const [goals, setGoals] = useState<Goal[] | null>(null);
  // Drives the schedule-aware opener below -- same ScheduleSlot[] shape Profile.tsx already
  // fetches independently.
  const [schedule, setSchedule] = useState<ScheduleSlot[] | null>(null);
  // Progress updates the child's therapists have sent (newest first).
  const [updates, setUpdates] = useState<ProgressUpdate[]>([]);
  // IEPs the child's therapists have shared (newest first).
  const [iepPlans, setIepPlans] = useState<IepPlan[]>([]);
  // Guided sessions the therapist set; the one being run, and the tab to return to afterwards.
  const [sessions, setSessions] = useState<HomeSessionSummary[]>([]);
  const [activeSession, setActiveSession] = useState<{ id?: string; practice?: "en" | "hi"; returnTo: View } | null>(null);
  // Picture schedules the therapist made; the one open full screen, and the tab to return to.
  const [visualSchedules, setVisualSchedules] = useState<VisualSchedule[]>([]);
  const [openSchedule, setOpenSchedule] = useState<{ id: string; returnTo: View } | null>(null);
  // The child's talking (AAC) board: undefined while loading, null when there isn't one yet.
  const [aacBoard, setAacBoard] = useState<AacBoard | null | undefined>(undefined);
  const [aacReturnTo, setAacReturnTo] = useState<View>("home");
  // A tapped reminder opens the app at /?kid=..&schedule=..: open that schedule once it's loaded.
  const [linkedSchedule, setLinkedSchedule] = useState<{ kidId: string | null; scheduleId: string } | null>(() => {
    try {
      const q = new URLSearchParams(window.location.search);
      const scheduleId = q.get("schedule");
      return scheduleId ? { kidId: q.get("kid"), scheduleId } : null;
    } catch {
      return null;
    }
  });
  // The real conversation thread, separate from the digest feed above -- persisted server-side
  // (companion.service.ts), fetched fresh whenever the kid changes.
  const [thread, setThread] = useState<CompanionMessage[]>([]);
  const [saveForTherapist, setSaveForTherapist] = useState<{ question: string; context: string } | null>(null);
  const [composerText, setComposerText] = useState("");
  const [sending, setSending] = useState(false);
  // Carries what was typed into the composer across the LogSession navigation when the companion
  // call decides this was a "log" intent -- LogSession seeds its own text field from this.
  const [pendingLogText, setPendingLogText] = useState<string | undefined>(undefined);
  // Scrolled to the bottom on load/update so the composer's conversation reads like a real chat
  // thread -- the most recent message already in view, not the top of the digest feed.
  const mainRef = useRef<HTMLElement>(null);

  function refetch() {
    return api
      .me(token)
      .then((p) => {
        setProfile(p);
        // The server is the source of truth once we're signed in -- localStorage was only a
        // fallback for the first paint before /me returned.
        if (p.languagePref === "hi" || p.languagePref === "en") setLang(p.languagePref);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) onSessionExpired();
        else setError(t("home.couldntLoad"));
      });
  }

  useEffect(() => {
    void refetch();
  }, [token, onSessionExpired]);

  // kid is computed here (not after the early returns below) so this effect can depend on
  // kid?.id -- hooks can't follow a conditional return, and the feed needs to refetch whenever
  // the parent switches kids via KidSwitcher, not just once on mount.
  const kids = profile?.kids ?? [];
  const kid: Kid | undefined = kids.find((k) => k.id === selectedKidId) ?? kids[0];
  const kidName = kid?.firstName || "your child";
  // Before any early return (hooks). // Worked out once per child and data load, not on every render: the card marks itself as shown
  // when it appears, so working it out again (on typing, or when other data arrives) would hide it.
  const opener = useMemo(() => (kid && goals && schedule ? computeOpener(kid.id, goals, schedule) : null), [kid?.id, goals, schedule]);

  useEffect(() => {
    if (!kid) return;
    setGoals(null);
    setSchedule(null);
    void api.listGoals(token, kid.id).then(setGoals).catch(() => setGoals([]));
    void api.listCompanionMessages(token, kid.id).then(setThread).catch(() => setThread([]));
    void api.listSchedule(token, kid.id).then(setSchedule).catch(() => setSchedule([]));
    void api.listUpdates(token, kid.id).then(setUpdates).catch(() => setUpdates([]));
    void api.listIepPlans(token, kid.id).then(setIepPlans).catch(() => setIepPlans([]));
    void api.listSessions(token, kid.id).then(setSessions).catch(() => setSessions([]));
    void loadSchedules(kid.id);
    void loadAac(kid.id);
  }, [token, kid?.id]);

  function loadAac(kidId: string) {
    return api
      .getAacBoard(token, kidId)
      ?.then((r) => {
        setAacBoard(r?.board ?? null);
        saveBoardOffline(kidId, r?.board ?? null);
      })
      // No connection: the copy kept on this phone, so the child can still talk.
      .catch(() => setAacBoard(loadBoardOffline(kidId)));
  }

  function loadSchedules(kidId: string) {
    return api
      .listVisualSchedules(token, kidId)
      ?.then((r) => setVisualSchedules(r?.schedules ?? []))
      .catch(() => setVisualSchedules([]));
  }

  // Photo links last about an hour: fetch fresh ones every 30 minutes and when the app comes back.
  useEffect(() => {
    if (!kid) return;
    const kidId = kid.id;
    const refresh = () => {
      if (document.visibilityState === "visible") void loadSchedules(kidId);
    };
    const timer = setInterval(refresh, 30 * 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [token, kid?.id]);

  // Reminders: keep this device's subscription fresh, and open a schedule when a reminder is tapped
  // while the app is already open.
  useEffect(() => {
    void refreshPush(token);
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type !== "open-url") return;
      const q = new URL(e.data.url).searchParams;
      const scheduleId = q.get("schedule");
      if (scheduleId) setLinkedSchedule({ kidId: q.get("kid"), scheduleId });
    };
    navigator.serviceWorker?.addEventListener("message", onMessage);
    return () => navigator.serviceWorker?.removeEventListener("message", onMessage);
  }, [token]);

  useEffect(() => {
    if (!linkedSchedule || !profile) return;
    if (linkedSchedule.kidId && kid?.id !== linkedSchedule.kidId && kids.some((k) => k.id === linkedSchedule.kidId)) {
      setSelectedKidId(linkedSchedule.kidId);
      return;
    }
    if (!visualSchedules.some((s) => s.id === linkedSchedule.scheduleId)) return;
    setOpenSchedule({ id: linkedSchedule.scheduleId, returnTo: "home" });
    setView("visualSchedule");
    setLinkedSchedule(null);
    try {
      window.history.replaceState(null, "", window.location.pathname);
    } catch {
      // fine
    }
  }, [linkedSchedule, profile, kid?.id, visualSchedules]);

  // useLayoutEffect (not useEffect) -- runs before paint, so the content never visibly flashes at
  // the top before jumping down. Keyed on whatever can change the scrollable content's height.
  useLayoutEffect(() => {
    mainRef.current?.scrollTo({ top: mainRef.current.scrollHeight });
  }, [thread.length, goals, schedule, view]);

  if (error) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--pv-bg)] px-6 text-center">
        <p className="text-[1.05rem] text-[var(--pv-ink-soft)]">{error}</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--pv-bg)]">
        <img src={mark} alt="" className="h-10 w-10 animate-pulse opacity-60" />
      </div>
    );
  }

  // Returning from any screen that can create evidence re-fetches goals so the feed below
  // reflects it immediately, rather than waiting for the next kid-switch to catch up. Also
  // refetches the thread -- a "log"-routed message was already persisted server-side before the
  // navigation into LogSession, so it only becomes visible here once we come back.
  function backToHome() {
    setView("home");
    if (kid) {
      void api.listGoals(token, kid.id).then(setGoals).catch(() => {});
      void api.listCompanionMessages(token, kid.id).then(setThread).catch(() => {});
      void api.listSchedule(token, kid.id).then(setSchedule).catch(() => {});
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const text = composerText.trim();
    if (!text || !kid || sending) return;
    setSending(true);
    setComposerText("");
    try {
      const result = await api.sendCompanionMessage(token, kid.id, text);
      if (result.intent === "log") {
        setPendingLogText(text);
        setView("logSession");
      } else {
        setThread((prev) => [
          ...prev,
          { id: `local-${Date.now()}-u`, role: "PARENT", content: text, createdAt: new Date().toISOString() },
          { id: `local-${Date.now()}-a`, role: "ASSISTANT", content: result.reply, createdAt: new Date().toISOString() }
        ]);
      }
    } catch (err) {
      setComposerText(text);
      if (err instanceof ApiError && err.status === 401) onSessionExpired();
    } finally {
      setSending(false);
    }
  }

  // IEP upload and Log session are one-off tasks with a clear end, so they still take over the
  // whole screen with their own Back button. Growth/Activities/Goals/Profile are top-level tabs and
  // render inside the shell below instead, so the bottom tab bar (left rail on wide screens) stays
  // visible on every tab -- no dead-end screens that need Back to get anywhere else.
  if (view === "iepUpload" && kid) {
    // Launched from the Goals tab, so finishing or backing out returns there.
    return <IepUpload token={token} kidId={kid.id} kidName={kidName} onBack={() => setView("goals")} />;
  }

  if (view === "updates" && kid) {
    return (
      <UpdatesView
        token={token}
        kidId={kid.id}
        kidName={kidName}
        updates={updates}
        onBack={() => setView("home")}
        onRead={(read) => setUpdates((prev) => prev.map((u) => (u.id === read.id ? read : u)))}
      />
    );
  }

  function startSession(sessionId: string) {
    setActiveSession({ id: sessionId, returnTo: view });
    setView("session");
  }

  function startPractice(language: "en" | "hi") {
    setActiveSession({ practice: language, returnTo: view });
    setView("session");
  }

  function openVisualSchedule(id: string) {
    setOpenSchedule({ id, returnTo: view });
    setView("visualSchedule");
  }

  function openAac() {
    setAacReturnTo(view);
    setView(aacBoard ? "aac" : "aacSetup");
  }

  if (view === "aacSetup" && kid) {
    return (
      <AacSetup
        token={token}
        kidId={kid.id}
        kidName={kidName}
        onCancel={() => setView(aacReturnTo)}
        onMade={(b) => {
          setAacBoard(b);
          saveBoardOffline(kid.id, b);
          setView("aac");
        }}
      />
    );
  }

  if (view === "aac" && kid && aacBoard) {
    return <AacTalk board={aacBoard} token={token} kidId={kid.id} onClose={() => setView(aacReturnTo)} onEdit={() => setView("aacEdit")} />;
  }

  if (view === "aacEdit" && kid && aacBoard) {
    const board = aacBoard;
    return (
      <AacEdit
        token={token}
        kidId={kid.id}
        initial={board}
        onCancel={() => setView("aac")}
        onSave={async (fields) => {
          try {
            const saved = await api.saveAacBoard(token, kid.id, board.id, fields, board.version);
            setAacBoard(saved);
            saveBoardOffline(kid.id, saved);
            setView("aac");
          } catch (err) {
            // Changed by the therapist meanwhile: load theirs so the next save works.
            if (err instanceof ApiError && err.status === 409) void loadAac(kid.id);
            throw err;
          }
        }}
        onDelete={async () => {
          await api.deleteAacBoard(token, kid.id, board.id);
          setAacBoard(null);
          saveBoardOffline(kid.id, null);
          setView(aacReturnTo);
        }}
      />
    );
  }

  function closeSchedule() {
    const back = openSchedule?.returnTo ?? "home";
    setOpenSchedule(null);
    if (kid) void loadSchedules(kid.id);
    if (back === "home") backToHome();
    else setView(back);
  }

  const shownSchedule = openSchedule ? visualSchedules.find((s) => s.id === openSchedule.id) : undefined;
  if (view === "visualSchedule" && kid && openSchedule && shownSchedule) {
    return <VisualScheduleView schedule={shownSchedule} token={token} kidId={kid.id} onEdit={() => setView("editSchedule")} onClose={closeSchedule} />;
  }

  if (view === "editSchedule" && kid && openSchedule && shownSchedule) {
    const s = shownSchedule;
    return (
      <ScheduleEditor
        token={token}
        kidId={kid.id}
        title={s.mine ? "Edit schedule" : "Time and reminder"}
        initial={{ title: s.title, kind: s.kind, language: s.language, steps: s.steps, days: s.days, time: s.time, remind: s.remind }}
        timingOnly={!s.mine}
        learnedTime={s.timing.source === "learned" ? s.timing.time : null}
        saveLabel="Save"
        onCancel={() => setView("visualSchedule")}
        onSave={async (f) => {
          const body = s.mine ? f : { time: f.time, remind: f.remind };
          const saved = await api.editVisualSchedule(token, kid.id, s.id, body);
          setVisualSchedules((list) => list.map((x) => (x.id === saved.id ? saved : x)));
          setView("visualSchedule");
        }}
        onDelete={
          s.mine
            ? async () => {
                await api.deleteVisualSchedule(token, kid.id, s.id);
                setVisualSchedules((list) => list.filter((x) => x.id !== s.id));
                setOpenSchedule(null);
                setView("activities");
              }
            : undefined
        }
      />
    );
  }

  if (view === "makeSchedule" && kid) {
    return (
      <ScheduleMaker
        token={token}
        kidId={kid.id}
        kidName={kidName}
        onCancel={() => setView("activities")}
        onSaved={() => {
          void loadSchedules(kid.id);
          setView("activities");
        }}
      />
    );
  }

  if (view === "session" && kid && activeSession) {
    return (
      <SessionRunner
        token={token}
        kidId={kid.id}
        kidName={kidName}
        sessionId={activeSession.id}
        practiceLanguage={activeSession.practice}
        onClose={() => {
          const back = activeSession.returnTo;
          setActiveSession(null);
          void api.listSessions(token, kid.id).then(setSessions).catch(() => {});
          if (back === "home") backToHome();
          else {
            setView(back);
            void api.listGoals(token, kid.id).then(setGoals).catch(() => {});
          }
        }}
      />
    );
  }

  if (view === "iepPlans" && kid) {
    return (
      <IepPlansView
        token={token}
        kidId={kid.id}
        kidName={kidName}
        plans={iepPlans}
        onBack={() => setView("home")}
        onRead={(read) => setIepPlans((prev) => prev.map((p) => (p.id === read.id ? read : p)))}
      />
    );
  }

  if (view === "logSession" && kid) {
    return (
      <LogSession
        token={token}
        kidId={kid.id}
        kidName={kidName}
        initialText={pendingLogText}
        onBack={() => {
          setPendingLogText(undefined);
          backToHome();
        }}
      />
    );
  }

  if (view === "growthV2" && kid) {
    return (
      <div className="flex h-dvh flex-col overflow-hidden bg-[var(--pv-bg)]">
        <GrowthV2 token={token} kidId={kid.id} kidName={kidName} onBack={() => setView("growth")} />
      </div>
    );
  }

  function selectTab(tab: (typeof TABS)[number]["id"]) {
    if (tab === view) return;
    // Going back to Home refetches so anything logged on another tab shows up in the feed.
    if (tab === "home") backToHome();
    else setView(tab);
  }

  // The active tab: a non-tab view (none reach here, they return early above) falls back to Home.
  const activeTab: (typeof TABS)[number]["id"] =
    view === "growth" || view === "activities" || view === "goals" || view === "profile" ? view : "home";

  // Dismissed-for-this-session only -- no server-side "don't suggest again" state built yet (that
  // was the original L11-style activation-gap pattern, deliberately not ported, see memory). A
  // reload brings the nudge back; this is a real, known limitation, not an oversight.
  const activeNudge = kid && !dismissed.has(kid.id + computeNudge(kid)) ? computeNudge(kid) : null;
  const feed = goals ? buildFeed(goals) : [];
  // Keep the first-use card focused on activation. It disappears as soon as the parent or care
  // team adds something meaningful, and can be dismissed for the current session if they want to
  // explore on their own. It deliberately does not depend on a new backend flag.
  const hasSupportingData = Boolean(
    sessions.length ||
      updates.length ||
      iepPlans.length ||
      visualSchedules.length ||
      aacBoard ||
      thread.length
  );
  // Optional profile nudges keep their place in the first-use sequence. Once a parent finishes
  // or dismisses that small prompt, the broader activation card is the next step.
  const showFirstUse = Boolean(kid && goals !== null && aacBoard !== undefined && !hasSupportingData && feed.length === 0 && !activeNudge && !dismissedFirstUse.has(kid.id));
  // The newest update stays on Home while it's unread, or for two weeks after it was sent.
  const latestUpdate = updates.find((u) => !u.readAt || Date.now() - new Date(u.sentAt).getTime() < 14 * 86_400_000) ?? null;
  // A session left halfway comes first, then one due today.
  const todaysSession = sessions.find((s) => s.inProgressRunId) ?? sessions.find((s) => s.dueToday) ?? null;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[var(--pv-bg)] md:flex-row">
      {/* Left rail on wide viewports -- bottom tabs (below) take over on narrow ones. */}
      <nav className="hidden w-56 flex-col gap-1 border-r border-[var(--pv-border)] bg-[var(--pv-surface)] p-4 md:flex">
        <div className="mb-4 flex items-center gap-2 px-2">
          <img src={mark} alt="" className="h-6 w-6" />
          <span className="text-[1rem] font-semibold text-[var(--pv-green-900)]">Pravnya</span>
        </div>
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            disabled={!tab.enabled}
            aria-current={tab.id === activeTab ? "page" : undefined}
            onClick={() => selectTab(tab.id)}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
              tab.id === activeTab ? "bg-[var(--pv-green-100)]" : tab.enabled ? "hover:bg-[var(--pv-border)]" : "cursor-default"
            }`}
          >
            <TabIcon tab={tab} />
            <NavLabel tab={tab} active={tab.id === activeTab} />
          </button>
        ))}
      </nav>

      {activeTab === "growth" && kid ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <ChildContextBar kid={kid} kids={kids} onSelect={setSelectedKidId}>Viewing progress</ChildContextBar>
          <Growth key={kid.id} token={token} kidId={kid.id} kidName={kidName} onOpenV2={() => setView("growthV2")} />
        </div>
      ) : activeTab === "activities" && kid ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <ChildContextBar kid={kid} kids={kids} onSelect={setSelectedKidId}>For {kidName}</ChildContextBar>
          <Activities key={kid.id + sessions.map((x) => x.lastRun?.id ?? "").join()} token={token} kidId={kid.id} kidName={kidName} sessions={sessions} onStartSession={startSession} onStartPractice={startPractice} visualSchedules={visualSchedules} onOpenSchedule={openVisualSchedule} onMakeSchedule={() => setView("makeSchedule")} hasAacBoard={!!aacBoard} onOpenAac={openAac} />
        </div>
      ) : activeTab === "goals" && kid ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <ChildContextBar kid={kid} kids={kids} onSelect={setSelectedKidId}>For {kidName}</ChildContextBar>
          <Goals
            key={kid.id}
            token={token}
            kidId={kid.id}
            onUploadIep={() => setView("iepUpload")}
            sharedPlan={iepPlans[0] ? <IepPlanCard plan={iepPlans[0]} kidName={kidName} onOpen={() => setView("iepPlans")} /> : null}
          />
        </div>
      ) : activeTab === "profile" && kid ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <ChildContextBar kid={kid} kids={kids} onSelect={setSelectedKidId}>Family & account</ChildContextBar>
          <Profile
            key={kid.id}
            token={token}
            kidId={kid.id}
            kidName={kidName}
            focusAccount={initialView === "profile"}
            account={
              <div className="flex flex-col gap-6">
                <ChildrenSection token={token} kids={kids} onChanged={refetch} />
                <NotificationsCard token={token} />
                <AccountSection
                  token={token}
                  name={profile.name}
                  email={profile.email}
                  scheduledPurgeAt={profile.scheduledPurgeAt ?? null}
                  onChanged={refetch}
                />
              </div>
            }
          />
        </div>
      ) : (
      <div className="flex min-h-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-[var(--pv-border)] bg-[var(--pv-surface)] px-5 py-3.5">
          <div>
            {kids.length > 1 && kid ? (
              <KidSwitcher kids={kids} selectedKidId={kid.id} onSelect={setSelectedKidId} />
            ) : (
              <p className="text-[1.05rem] font-semibold text-[var(--pv-ink)]">{kidName}</p>
            )}
            <p className="text-xs text-[var(--pv-ink-faint)]">{profile.name ? `Signed in as ${profile.name}` : profile.email}</p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--pv-ink-soft)] transition hover:bg-[var(--pv-border)]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path
                d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </header>

        {/* Outside the scrolling feed: Home opens scrolled to the bottom, and this must always be seen. */}
        {profile.scheduledPurgeAt ? (
          <div className="mx-auto w-full max-w-2xl px-5 pt-3">
            <DeletionBanner token={token} scheduledPurgeAt={profile.scheduledPurgeAt} onChanged={refetch} />
          </div>
        ) : null}
        <main ref={mainRef} className="mx-auto flex w-full min-h-0 max-w-2xl flex-1 flex-col gap-3 overflow-y-auto px-5 py-6">
          {showFirstUse && kid ? (
            <FirstUseCard
              kidName={kidName}
              hasGoals={Boolean(goals?.length)}
              onOpenAac={openAac}
              onMakeSchedule={() => setView("makeSchedule")}
              onOpenActivities={() => setView("activities")}
              onLogMoment={() => setView("logSession")}
              onOpenGoals={() => setView("goals")}
              onDismiss={() => setDismissedFirstUse((prev) => new Set(prev).add(kid.id))}
            />
          ) : activeNudge && kid ? (
            <NudgeCard
              type={activeNudge}
              kidId={kid.id}
              kidName={kidName}
              token={token}
              onResolved={refetch}
              onDismiss={() => setDismissed((prev) => new Set(prev).add(kid.id + activeNudge))}
            />
          ) : null}

          {latestUpdate?.readAt ? <UpdateCard update={latestUpdate} onOpen={() => setView("updates")} /> : null}

          {feed.map((item, i) => (
            <FeedCard key={i} item={item} kidName={kidName} onNavigate={setView} />
          ))}

          {!showFirstUse && !activeNudge && feed.length === 0 && thread.length === 0 ? (
            <div className="rounded-2xl bg-[var(--pv-surface)] px-4 py-3">
              <div className="mb-1 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--pv-green-100)] text-sm">🤖</span>
                <span className="text-sm font-medium text-[var(--pv-ink-faint)]">{t("nudges.pravnya")}</span>
              </div>
              <p className="text-[0.98rem] leading-relaxed text-[var(--pv-ink)]">
                {goals === null ? t("home.loadingUpdates", { kidName }) : t("home.welcomeMessage", { kidName })}
              </p>
            </div>
          ) : null}

          {thread.map((message, i) => {
            const prev = i > 0 ? thread[i - 1] : null;
            const prevParentText = message.role === "ASSISTANT" && prev?.role === "PARENT" ? prev.content : undefined;
            return (
              <ThreadMessage
                key={message.id}
                message={message}
                previousParentText={prevParentText}
                onSaveForTherapist={kid ? (q, c) => setSaveForTherapist({ question: q, context: c }) : undefined}
              />
            );
          })}

          {/* Home opens scrolled to the bottom, so an unread update sits here, right above the composer. */}
          {latestUpdate && !latestUpdate.readAt ? <UpdateCard update={latestUpdate} onOpen={() => setView("updates")} /> : null}
          {iepPlans[0] && !iepPlans[0].readAt ? <IepPlanCard plan={iepPlans[0]} kidName={kidName} onOpen={() => setView("iepPlans")} /> : null}
          {todaysSession ? <TodaysSessionCard session={todaysSession} kidName={kidName} onStart={() => startSession(todaysSession.id)} /> : null}
          <TodaysSchedulesCard token={token} schedules={visualSchedules} kidName={kidName} onOpen={openVisualSchedule} />
          {aacBoard ? (
            <>
              <button type="button" onClick={openAac} className="flex w-full items-center gap-3 rounded-2xl border border-[var(--pv-border)] bg-[var(--pv-surface)] p-4 text-left">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--pv-green-100)] text-lg">🗣️</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.98rem] font-semibold text-[var(--pv-ink)]">{kidName}'s talking board</span>
                  <span className="block text-xs text-[var(--pv-ink-faint)]">Open it for {kidName} to tap and talk</span>
                </span>
                <span className="text-sm font-semibold text-[var(--pv-green-700)]">Open</span>
              </button>
              {kid ? <AacWeeklyCard token={token} kidId={kid.id} kidName={kidName} /> : null}
            </>
          ) : null}

          {opener && kid ? (
            <OpenerCard
              opener={opener}
              kidId={kid.id}
              kidName={kidName}
              onSeeGrowth={() => setView("growth")}
              onLogIt={(seedText) => {
                setPendingLogText(seedText);
                setView("logSession");
              }}
            />
          ) : null}
        </main>

        <footer className="border-t border-[var(--pv-border)] bg-[var(--pv-surface)] px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto flex w-full max-w-2xl items-center gap-2">
            <form onSubmit={handleSend} className="flex flex-1 items-center gap-2 rounded-full border border-[var(--pv-border)] bg-[var(--pv-bg)] px-4 py-2.5">
              <input
                type="text"
                value={composerText}
                onChange={(e) => setComposerText(e.target.value)}
                placeholder={t("home.askPlaceholder", { kidName })}
                disabled={sending}
                className="min-w-0 flex-1 bg-transparent text-[0.95rem] text-[var(--pv-ink)] outline-none placeholder:text-[var(--pv-ink-faint)] disabled:opacity-60"
              />
              <button type="submit" disabled={sending || !composerText.trim()} className="flex-shrink-0 text-xs font-semibold text-[var(--pv-green-700)] disabled:text-[var(--pv-ink-faint)]">
                {sending ? "..." : "Send"}
              </button>
            </form>
            <button
              type="button"
              onClick={() => setView("logSession")}
              aria-label="Log with a photo or voice note"
              className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border border-[var(--pv-border)] bg-[var(--pv-bg)] text-[1.05rem] transition hover:border-[var(--pv-green-500)]"
            >
              📷
            </button>
          </div>
        </footer>
      </div>
      )}

      {/* Bottom tabs on narrow viewports -- shown on every tab, not just Home. */}
      <nav className="flex border-t border-[var(--pv-border)] bg-[var(--pv-surface)] pb-[env(safe-area-inset-bottom)] md:hidden">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            disabled={!tab.enabled}
            aria-current={tab.id === activeTab ? "page" : undefined}
            onClick={() => selectTab(tab.id)}
            className="flex flex-1 flex-col items-center gap-0.5 py-2.5"
          >
            <TabIcon tab={tab} />
            <NavLabel tab={tab} active={tab.id === activeTab} />
          </button>
        ))}
      </nav>
      {saveForTherapist && kid ? (
        <SaveForTherapistModal
          token={token}
          kidId={kid.id}
          question={saveForTherapist.question}
          context={saveForTherapist.context}
          onSaved={() => setSaveForTherapist(null)}
          onCancel={() => setSaveForTherapist(null)}
        />
      ) : null}
    </div>
  );
}
