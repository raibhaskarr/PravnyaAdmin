import { useEffect, useState } from "react";
import { api, ApiError, type TherapistQuestion } from "../api/client";

// A compact "Questions for your care team" block on Profile. Shows open questions first, then
// up to a handful of recently-resolved ones for context ("what did we already ask?"). The parent
// can delete an open question they changed their mind about; resolved ones are read-only.

function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function QuestionsCard({ token, kidId }: { token: string; kidId: string }) {
  const [questions, setQuestions] = useState<TherapistQuestion[] | null>(null);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function refetch() {
    setError("");
    api
      .listTherapistQuestions(token, kidId)
      .then((list) => setQuestions(list ?? []))
      .catch((err) => setError(err instanceof ApiError ? err.message : "Couldn't load your questions."));
  }
  useEffect(() => {
    refetch();
  }, [token, kidId]);

  async function remove(id: string) {
    if (!window.confirm("Remove this question? The therapist won't see it.")) return;
    setDeletingId(id);
    try {
      await api.deleteTherapistQuestion(token, kidId, id);
      refetch();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't delete.");
    } finally {
      setDeletingId(null);
    }
  }

  const open = (questions ?? []).filter((q) => !q.resolvedAt);
  const resolved = (questions ?? []).filter((q) => q.resolvedAt);

  return (
    <section>
      <h2 className="mb-2 text-[0.78rem] font-bold uppercase tracking-wide text-[var(--pv-ink-faint)]">Questions for the care team</h2>
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--pv-border)] bg-[var(--pv-surface)] px-4 py-4">
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {questions === null ? (
          <p className="text-sm text-[var(--pv-ink-faint)]">Loading…</p>
        ) : questions.length === 0 ? (
          <p className="text-sm text-[var(--pv-ink-faint)]">
            When Pravnya says to check with your therapist, you can save the question here. They'll see it on their side.
          </p>
        ) : (
          <>
            {open.length ? (
              <ul className="flex flex-col gap-2">
                {open.map((q) => (
                  <li key={q.id} className="rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 py-2.5">
                    <p className="text-[0.95rem] text-[var(--pv-ink)]">{q.text}</p>
                    <div className="mt-1 flex items-center justify-between gap-2 text-xs text-[var(--pv-ink-faint)]">
                      <span>
                        For {q.therapist?.name ?? "your therapist"} · {formatDay(q.askedAt)}
                      </span>
                      <button
                        type="button"
                        onClick={() => remove(q.id)}
                        disabled={deletingId === q.id}
                        className="font-semibold text-red-600 hover:underline disabled:opacity-50"
                      >
                        {deletingId === q.id ? "…" : "Remove"}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}

            {resolved.length ? (
              <div className="flex flex-col gap-1.5 border-t border-[var(--pv-border)] pt-3">
                <p className="text-xs font-medium uppercase tracking-wide text-[var(--pv-ink-faint)]">Recently discussed</p>
                <ul className="flex flex-col gap-1.5">
                  {resolved.slice(0, 5).map((q) => (
                    <li key={q.id} className="rounded-lg px-1 py-1 text-sm text-[var(--pv-ink-soft)]">
                      <span className="line-through">{q.text}</span>
                      <span className="ml-1.5 text-xs text-[var(--pv-ink-faint)]">
                        · {q.resolvedBy ? `discussed with ${q.resolvedBy.name}` : "discussed"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
