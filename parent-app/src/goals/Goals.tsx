import { useEffect, useState } from "react";
import { api, ApiError, type Centre, type Goal } from "../api/client";
import mark from "../brand/mark.svg";
import { EditEvidenceForm } from "./EditEvidenceForm";
import { LogEvidenceForm } from "./LogEvidenceForm";

const STATUS_LABEL: Record<Goal["status"], string> = {
  ACTIVE: "Active",
  ACHIEVED: "Achieved",
  DISCONTINUED: "Discontinued"
};

function evidenceCount(goal: Goal): number {
  return goal.items.reduce((sum, item) => sum + item.evidence.length, 0);
}

function formatDate(date: string | null): string {
  if (!date) return "—";
  return new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

// null createdById is the one real signal available: the only way a parent-owned kid gets a goal
// today is the IEP-accept flow, which never sets it. A goal a therapist created or edited always
// has it set. Same "Home when null" convention as evidence's centre, just on the other field.
function goalSourceLabel(goal: Goal): string {
  return goal.createdById ? "Added by your care team" : "From your IEP upload";
}

function evidenceSourceLabel(centre: Centre | null): string {
  return centre?.name ?? "Logged by you at home";
}

// Previous version put this mapping in plain gray prose next to the title -- indistinguishable
// from any other description text, which is exactly the feedback that came back ("I don't see the
// mapping"). A tag reads as a cross-reference at a glance; plain text doesn't. Orange, not the
// green used for the provenance badge below, so the two badge types stay visually distinct from
// each other, not just from body text. A full pill (rounded-full) works for a short word but a
// domain+skill string stretched the capsule into a wide stadium shape that out-shouted the title
// above it -- rounded-md, no border, reads as a calm label at any length instead of a banner.
function MappingTag({ goal }: { goal: Goal }) {
  return (
    <span className="inline-flex items-start gap-1.5 rounded-md bg-[var(--pv-orange-100)] px-2 py-1 text-[0.72rem] font-medium leading-snug text-[#8a5a1f]">
      <span aria-hidden="true" className="mt-px">🏷️</span>
      {goal.canonicalSkill.domain.name} › {goal.canonicalSkill.name}
    </span>
  );
}

function ProvenanceTag({ label }: { label: string }) {
  return (
    <span className="inline-block rounded-full bg-[var(--pv-green-100)] px-2.5 py-1 text-xs font-medium text-[var(--pv-green-900)]">
      {label}
    </span>
  );
}

const OUTCOME_LABEL: Record<string, string> = {
  CORRECT: "Did it independently",
  PARTIAL: "Needed a little help",
  ATTEMPTED: "Gave it a try",
  INCORRECT: "Not yet",
  NOT_OBSERVED: "Didn't get a chance",
  UNKNOWN: "Logged"
};

function GoalDetail({
  goal,
  token,
  kidId,
  onLogged,
  onBack
}: {
  goal: Goal;
  token: string;
  kidId: string;
  onLogged: () => void;
  onBack: () => void;
}) {
  const [logging, setLogging] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const recentEvidence = goal.items
    .flatMap((item) => item.evidence.map((e) => ({ ...e, itemLabel: item.customText ?? item.canonicalSkillItem?.displayName ?? "General practice" })))
    .sort((a, b) => (b.logDate ?? "").localeCompare(a.logDate ?? ""))
    .slice(0, 10);

  return (
    <div className="flex flex-col gap-4">
      <button type="button" onClick={onBack} className="self-start text-sm font-medium text-[var(--pv-green-700)] hover:underline">
        ← All goals
      </button>
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-[var(--pv-ink-faint)]">{goal.discipline.name}</p>
        <h2 className="mt-1 text-[1.3rem] font-semibold text-[var(--pv-ink)]">{goal.title}</h2>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <MappingTag goal={goal} />
          <ProvenanceTag label={goalSourceLabel(goal)} />
        </div>
      </div>

      {logging ? (
        <LogEvidenceForm
          goal={goal}
          token={token}
          kidId={kidId}
          onLogged={() => {
            setLogging(false);
            onLogged();
          }}
          onCancel={() => setLogging(false)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setLogging(true)}
          className="w-full rounded-2xl bg-[var(--pv-green-700)] px-5 py-3.5 text-[1.05rem] font-semibold text-white transition active:bg-[var(--pv-green-900)]"
        >
          Log something for this goal
        </button>
      )}

      <div>
        <p className="mb-2 text-sm font-medium text-[var(--pv-ink-soft)]">Recent entries</p>
        {recentEvidence.length === 0 ? (
          <p className="text-sm text-[var(--pv-ink-faint)]">Nothing logged yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {recentEvidence.map((e) =>
              editingId === e.id ? (
                <li key={e.id}>
                  <EditEvidenceForm
                    goal={goal}
                    entry={e}
                    token={token}
                    kidId={kidId}
                    onSaved={() => {
                      setEditingId(null);
                      onLogged();
                    }}
                    onDeleted={() => {
                      setEditingId(null);
                      onLogged();
                    }}
                    onCancel={() => setEditingId(null)}
                  />
                </li>
              ) : (
                <li key={e.id} className="rounded-xl border border-[var(--pv-border)] bg-[var(--pv-surface)] px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-sm font-medium text-[var(--pv-ink)]">{e.itemLabel}</span>
                    <div className="flex flex-shrink-0 items-center gap-2">
                      {e.editedAt ? (
                        <span className="rounded-full bg-[var(--pv-orange-100)] px-1.5 py-0.5 text-[0.65rem] font-medium text-[#8a5a1f]">Edited</span>
                      ) : null}
                      <span className="text-xs text-[var(--pv-ink-faint)]">{formatDate(e.logDate)}</span>
                    </div>
                  </div>
                  <p className="text-sm text-[var(--pv-ink-soft)]">{OUTCOME_LABEL[e.outcome] ?? e.outcome}</p>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <p className="text-xs text-[var(--pv-ink-faint)]">{evidenceSourceLabel(e.centre)}</p>
                    {/* Only entries the parent can actually change -- a therapist-logged one isn't the parent's to edit. */}
                    {!e.centre ? (
                      <button
                        type="button"
                        onClick={() => setEditingId(e.id)}
                        className="text-xs font-semibold text-[var(--pv-green-700)] hover:underline"
                      >
                        Edit
                      </button>
                    ) : null}
                  </div>
                </li>
              )
            )}
          </ul>
        )}
      </div>
    </div>
  );
}

export function Goals({
  token,
  kidId,
  onUploadIep,
  sharedPlan = null
}: {
  token: string;
  kidId: string;
  onUploadIep: () => void;
  /** The newest IEP the care team shared, shown above the goals list. */
  sharedPlan?: React.ReactNode;
}) {
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  function refetch() {
    return api
      .listGoals(token, kidId)
      .then(setGoals)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Couldn't load goals. Try again."));
  }

  useEffect(() => {
    void refetch();
  }, [token, kidId]);

  const selected = goals?.find((g) => g.id === selectedId) ?? null;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--pv-bg)]">
      <header className="flex min-h-16 items-center gap-3 border-b border-[var(--pv-border)] bg-[var(--pv-surface)] px-5 py-3.5">
        {selected ? (
          <button type="button" onClick={() => setSelectedId(null)} aria-label="Back" className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--pv-ink-soft)] transition hover:bg-[var(--pv-border)]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ) : null}
        <p className="flex-1 text-[1.05rem] font-semibold text-[var(--pv-ink)]">Goals</p>
        {!selected ? (
          <button type="button" onClick={onUploadIep} className="text-[0.88rem] font-semibold text-[var(--pv-green-700)]">
            Upload IEP
          </button>
        ) : null}
      </header>

      <main className="mx-auto w-full min-h-0 max-w-2xl flex-1 overflow-y-auto px-5 py-6">
        {sharedPlan && !selected ? <div className="mb-4">{sharedPlan}</div> : null}
        {error ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : !goals ? (
          <div className="flex justify-center py-10">
            <img src={mark} alt="" className="h-8 w-8 animate-pulse opacity-60" />
          </div>
        ) : selected ? (
          <GoalDetail goal={selected} token={token} kidId={kidId} onLogged={refetch} onBack={() => setSelectedId(null)} />
        ) : goals.length === 0 ? (
          <p className="text-sm text-[var(--pv-ink-faint)]">Goals show up here once they're added -- from an uploaded IEP or your care team.</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {goals.map((goal) => (
              <li key={goal.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(goal.id)}
                  className="w-full rounded-2xl border border-[var(--pv-border)] bg-[var(--pv-surface)] px-4 py-3 text-left transition hover:border-[var(--pv-green-500)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[0.98rem] font-medium text-[var(--pv-ink)]">{goal.title}</p>
                    {goal.status !== "ACTIVE" ? (
                      <span className="flex-shrink-0 rounded-full bg-[var(--pv-border)] px-2 py-0.5 text-xs font-medium text-[var(--pv-ink-soft)]">
                        {STATUS_LABEL[goal.status]}
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <MappingTag goal={goal} />
                  </div>
                  <p className="mt-1.5 text-xs text-[var(--pv-ink-faint)]">
                    {evidenceCount(goal)} entr{evidenceCount(goal) === 1 ? "y" : "ies"} · {goalSourceLabel(goal)}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
