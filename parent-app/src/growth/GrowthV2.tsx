import { useEffect, useState } from "react";
import { api, ApiError, type Goal, type GrowthNarrative } from "../api/client";
import mark from "../brand/mark.svg";
import { buildGrowthGoals, buildGrowthMoments, Glyph, type GrowthGoalView } from "./Growth";

function fallbackParagraph(goals: GrowthGoalView[], kidName: string) {
  const top = goals.find((goal) => goal.trend === "up") ?? goals[0];
  return top
    ? `${kidName} is ${top.statusPhrase.toLowerCase()} on "${top.goalTitle}" — ${top.evidenceCount} moment${top.evidenceCount === 1 ? "" : "s"} logged.`
    : "No practice history logged yet.";
}

function GoalSummary({ goal }: { goal: GrowthGoalView }) {
  return (
    <div className="flex items-center gap-3 border-b border-[var(--pv-border)] px-4 py-3.5 last:border-b-0">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.9rem] font-semibold text-[var(--pv-ink)]">{goal.goalTitle}</p>
        <p className="mt-0.5 text-[0.76rem] text-[var(--pv-ink-soft)]">{goal.statusPhrase}</p>
        <p className="mt-1 text-[0.7rem] text-[var(--pv-ink-faint)]">
          {goal.evidenceCount} moment{goal.evidenceCount === 1 ? "" : "s"} · {goal.environments.join(" & ") || "No setting logged yet"}
        </p>
      </div>
      <Glyph levels={goal.glyphLevels} />
    </div>
  );
}

export function GrowthV2({ token, kidId, kidName, onBack }: { token: string; kidId: string; kidName: string; onBack: () => void }) {
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [narrative, setNarrative] = useState<GrowthNarrative | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    setGoals(null);
    setNarrative(null);
    setError("");
    void api.listGoals(token, kidId).then((value) => current && setGoals(value)).catch((err) => current && setError(err instanceof ApiError ? err.message : "Couldn't load Growth V2. Try again."));
    void api.getGrowthNarrative(token, kidId).then((value) => current && setNarrative(value ?? null)).catch(() => current && setNarrative(null));
    return () => {
      current = false;
    };
  }, [token, kidId]);

  const goalViews = goals ? buildGrowthGoals(goals) : [];
  const moments = goals ? buildGrowthMoments(goals, 3) : [];
  const stronger = goalViews.filter((goal) => goal.trend === "up");
  const acrossSettings = goalViews.filter((goal) => goal.environments.length > 1);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--pv-bg)]">
      <header className="flex min-h-16 items-center gap-3 border-b border-[var(--pv-border)] bg-[var(--pv-surface)] px-5 py-3.5">
        <button type="button" onClick={onBack} className="rounded-full px-2 py-1 text-sm font-semibold text-[var(--pv-green-700)]">← Growth</button>
        <p className="min-w-0 flex-1 text-[1.05rem] font-semibold text-[var(--pv-ink)]">Growth V2</p>
        <span className="rounded-full bg-[var(--pv-orange-100)] px-2 py-1 text-[0.65rem] font-bold text-[#9A5B18]">Pilot</span>
      </header>

      <main className="mx-auto w-full min-h-0 max-w-2xl flex-1 overflow-y-auto px-5 py-6">
        {error ? <p className="text-sm text-red-600">{error}</p> : !goals ? (
          <div className="flex justify-center py-10"><img src={mark} alt="" className="h-8 w-8 animate-pulse opacity-60" /></div>
        ) : goalViews.length === 0 ? (
          <p className="text-sm text-[var(--pv-ink-faint)]">No practice history logged for {kidName} yet.</p>
        ) : (
          <>
            <div className="mb-2 text-[0.7rem] font-extrabold uppercase tracking-[0.14em] text-[var(--pv-green-700)]">A clearer story from the same records</div>
            <section className="mb-4 rounded-3xl px-5 py-5 text-white shadow-md" style={{ background: "linear-gradient(155deg, var(--pv-green-700), var(--pv-green-900))" }}>
              <div className="mb-1.5 flex items-center justify-between gap-2 text-[0.72rem] font-extrabold uppercase tracking-wide opacity-80"><span>Growth highlight</span><span className="normal-case tracking-normal">{narrative ? "AI-assisted · last 30 days" : "Based on logged moments"}</span></div>
              <p className="m-0 text-[1rem] font-bold leading-snug">{narrative?.paragraph ?? fallbackParagraph(goalViews, kidName)}</p>
            </section>
            <div className="mb-4 grid grid-cols-3 gap-2">
              {[[stronger.length, "Getting stronger"], [acrossSettings.length, "Across settings"], [goalViews.length, "Goals with evidence"]].map(([value, label]) => (
                <div key={label} className="rounded-xl border border-[var(--pv-border)] bg-[var(--pv-surface)] px-2.5 py-3 text-center"><div className="text-[1.3rem] font-extrabold text-[var(--pv-green-700)]">{value}</div><div className="mt-0.5 text-[0.66rem] font-bold leading-tight text-[var(--pv-ink-faint)]">{label}</div></div>
              ))}
            </div>
            <div className="mb-1.5 text-[0.78rem] font-bold uppercase tracking-wide text-[var(--pv-ink-faint)]">What the records show</div>
            <div className="mb-4 rounded-2xl border border-[var(--pv-border)] bg-[var(--pv-surface)] shadow-sm">{goalViews.map((goal) => <GoalSummary key={goal.goalId} goal={goal} />)}</div>
            {moments.length ? <section className="rounded-2xl border border-[var(--pv-border)] bg-[var(--pv-surface)] px-4 py-3.5 shadow-sm"><div className="mb-2 text-[0.88rem] font-extrabold text-[var(--pv-ink)]">Recent moments</div>{moments.map((moment, index) => <div key={`${moment.date}-${moment.goalTitle}-${index}`} className="flex items-start gap-2 py-1.5 text-[0.78rem] text-[var(--pv-ink-soft)]"><span className="mt-1.5 h-[7px] w-[7px] flex-shrink-0 rounded-full" style={{ background: moment.environment === "Home" ? "var(--pv-orange-500)" : "var(--pv-green-500)" }} /><span>{moment.goalTitle} — {moment.title}</span></div>)}</section> : null}
          </>
        )}
      </main>
    </div>
  );
}
