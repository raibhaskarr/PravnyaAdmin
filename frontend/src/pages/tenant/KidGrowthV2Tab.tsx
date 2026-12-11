import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../api/client";
import type { Goal, GrowthNarrative } from "../../api/types";
import { LoadError } from "../../components/LoadError";
import { buildGrowthGoals, buildGrowthMoments, Glyph, REAL_GROWTH_CSS, type GrowthGoalView } from "./realGrowth";

function fallbackParagraph(goals: GrowthGoalView[], kidLabel: string) {
  const top = goals.find((goal) => goal.trend === "up") ?? goals[0];
  return top
    ? `${kidLabel} is ${top.statusPhrase.toLowerCase()} on "${top.goalTitle}" — ${top.evidenceCount} moment${top.evidenceCount === 1 ? "" : "s"} logged.`
    : "No practice history logged yet.";
}

function environmentsLabel(environments: string[]) {
  if (environments.length === 0) return "No setting logged yet";
  return environments.join(" & ");
}

function V2GoalRow({ goal }: { goal: GrowthGoalView }) {
  return (
    <div className="gp-v2-goal-row">
      <div className="gp-skill-txt">
        <div className="gp-skill-name">{goal.goalTitle}</div>
        <div className="gp-skill-status">{goal.statusPhrase}</div>
        <div className="gp-evidence-line">
          {goal.evidenceCount} moment{goal.evidenceCount === 1 ? "" : "s"} · <b>{environmentsLabel(goal.environments)}</b>
        </div>
      </div>
      <Glyph levels={goal.glyphLevels} />
    </div>
  );
}

export function GrowthV2View({ kidId, kidLabel }: { kidId: string; kidLabel: string }) {
  const { token } = useAuth();
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [narrative, setNarrative] = useState<GrowthNarrative | null>(null);
  const [error, setError] = useState(false);

  function load() {
    setGoals(null);
    setNarrative(null);
    setError(false);
    void api.listGoals(token!, kidId).then(setGoals).catch(() => setError(true));
    void api.getGrowthNarrative(token!, kidId).then((loadedNarrative) => setNarrative(loadedNarrative ?? null)).catch(() => setNarrative(null));
  }

  useEffect(load, [token, kidId]);

  if (error) return <LoadError message="We couldn't load Growth V2 for this kid." onRetry={load} />;
  if (!goals) return <p className="empty-state">Loading Growth V2...</p>;

  const goalViews = buildGrowthGoals(goals);
  const moments = buildGrowthMoments(goals, 3);
  const stronger = goalViews.filter((goal) => goal.trend === "up");
  const crossEnvironment = goalViews.filter((goal) => goal.environments.length > 1);

  return (
    <div className="gp-root">
      <style>{REAL_GROWTH_CSS + GROWTH_V2_CSS}</style>
      <div className="gp-screen gp-v2-screen">
        <div className="gp-app-topbar">
          <div className="gp-avatar">{kidLabel.charAt(0)}</div>
          <div>
            <div className="gp-child-name">{kidLabel}'s Growth V2</div>
            <div className="gp-child-sub">Pilot view · same logged evidence as Growth</div>
          </div>
          <span className="gp-v2-badge">Pilot</span>
        </div>

        {goalViews.length === 0 ? (
          <p className="gp-empty">No practice history logged for this kid yet.</p>
        ) : (
          <>
            <div className="gp-hero gp-v2-hero">
              <div className="gp-hero-eyebrow">Growth highlight <span className="gp-v2-hero-meta">{narrative ? "AI-assisted · last 30 days" : "Based on logged moments"}</span></div>
              <p>{narrative?.paragraph ?? fallbackParagraph(goalViews, kidLabel)}</p>
            </div>
            <div className="gp-stat-row">
              <div className="gp-stat-tile"><div className="gp-stat-num">{stronger.length}</div><div className="gp-stat-lbl">Getting stronger</div></div>
              <div className="gp-stat-tile"><div className="gp-stat-num">{crossEnvironment.length}</div><div className="gp-stat-lbl">Across settings</div></div>
              <div className="gp-stat-tile"><div className="gp-stat-num">{goalViews.length}</div><div className="gp-stat-lbl">Goals with evidence</div></div>
            </div>
            <div className="gp-v2-section-label">What the records show</div>
            <div className="gp-card gp-rows-card">
              {goalViews.map((goal) => <V2GoalRow key={goal.goalId} goal={goal} />)}
            </div>
            {moments.length > 0 ? (
              <div className="gp-card gp-teaser-card">
                <div className="gp-teaser-head"><div><div className="gp-teaser-title">Recent moments</div><div className="gp-teaser-sub">From the same structured records</div></div></div>
                {moments.map((moment, index) => <div key={`${moment.date}-${moment.goalTitle}-${index}`} className="gp-teaser-row"><span className={`gp-teaser-dot ${moment.environment === "Home" ? "gp-home" : ""}`} />{moment.goalTitle} — {moment.title}</div>)}
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

const GROWTH_V2_CSS = `
.gp-v2-screen { max-width: 560px; }
.gp-v2-badge { margin-left: auto; background: var(--gp-orange-100); color: #9A5B18; border-radius: 999px; padding: 0.25rem 0.55rem; font-size: 0.65rem; font-weight: 800; }
.gp-v2-hero { margin-top: 0.2rem; }
.gp-v2-hero-meta { float: right; text-transform: none; letter-spacing: 0; font-weight: 600; }
.gp-v2-section-label { color: var(--gp-ink-faint); font-size: 0.78rem; font-weight: 800; letter-spacing: 0.05em; margin: 1.1rem 0 0.5rem 0.1rem; text-transform: uppercase; }
.gp-v2-goal-row { align-items: center; border-bottom: 1px solid var(--gp-border); display: flex; gap: 0.6rem; padding: 0.8rem 0.2rem; }
.gp-v2-goal-row:last-child { border-bottom: none; }
`;
