import { useEffect, useState } from "react";
import { Button } from "primereact/button";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../api/client";
import type { TherapistQuestion } from "../../api/types";

// Questions the parent routed to this kid's care team from Ask Pravnya. Open at the top, then
// the last couple of weeks of resolved ones for context. Any staff user the parent's kid is
// visible to can mark one discussed; the stamp records who did it.

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function KidTherapistQuestionsTab({ kidId }: { kidId: string }) {
  const { token } = useAuth();
  const [questions, setQuestions] = useState<TherapistQuestion[] | null>(null);
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [error, setError] = useState("");

  function refetch() {
    setError("");
    api
      .listKidTherapistQuestions(token!, kidId)
      .then((list) => setQuestions(list ?? []))
      .catch(() => setError("Couldn't load the questions."));
  }
  useEffect(() => {
    setQuestions(null);
    refetch();
  }, [token, kidId]);

  async function resolve(q: TherapistQuestion) {
    setActioningId(q.id);
    try {
      await api.resolveKidTherapistQuestion(token!, kidId, q.id);
      refetch();
    } catch {
      setError("Couldn't mark discussed.");
    } finally {
      setActioningId(null);
    }
  }

  async function reopen(q: TherapistQuestion) {
    setActioningId(q.id);
    try {
      await api.reopenKidTherapistQuestion(token!, kidId, q.id);
      refetch();
    } catch {
      setError("Couldn't reopen.");
    } finally {
      setActioningId(null);
    }
  }

  if (!questions) return <p className="empty-state">Loading...</p>;

  const open = questions.filter((q) => !q.resolvedAt);
  const resolved = questions.filter((q) => q.resolvedAt);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem", maxWidth: 720 }}>
      {error ? <p className="error-text">{error}</p> : null}

      {open.length === 0 && resolved.length === 0 ? (
        <p className="empty-state">No questions from the parent yet.</p>
      ) : null}

      {open.length ? (
        <section>
          <h3 className="field-label" style={{ marginBottom: "0.5rem" }}>Open ({open.length})</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            {open.map((q) => (
              <QuestionRow key={q.id} question={q} action="resolve" busy={actioningId === q.id} onAction={() => resolve(q)} />
            ))}
          </div>
        </section>
      ) : null}

      {resolved.length ? (
        <section>
          <h3 className="field-label" style={{ marginBottom: "0.5rem" }}>Recently discussed</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {resolved.map((q) => (
              <QuestionRow key={q.id} question={q} action="reopen" busy={actioningId === q.id} onAction={() => reopen(q)} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function QuestionRow({ question, action, busy, onAction }: { question: TherapistQuestion; action: "resolve" | "reopen"; busy: boolean; onAction: () => void }) {
  return (
    <div className="card" style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
      <p style={{ margin: 0, fontWeight: 500 }}>{question.text}</p>
      <div className="hint-text" style={{ fontSize: 12 }}>
        From {question.parent.displayName ?? "parent"} ·{" "}
        {question.therapist ? `for ${question.therapist.name}` : "for the care team"} · asked {formatWhen(question.askedAt)}
        {question.resolvedAt && question.resolvedBy ? ` · discussed by ${question.resolvedBy.name} on ${formatWhen(question.resolvedAt)}` : null}
      </div>
      {question.context ? (
        <details>
          <summary className="hint-text" style={{ fontSize: 12, cursor: "pointer" }}>Pravnya's answer at the time</summary>
          <p style={{ margin: "0.3rem 0 0", fontSize: 13, color: "var(--pv-ink-soft)" }}>{question.context}</p>
        </details>
      ) : null}
      <div>
        <Button
          label={action === "resolve" ? "Mark discussed" : "Reopen"}
          className={`p-button-sm ${action === "reopen" ? "p-button-outlined" : ""}`}
          disabled={busy}
          onClick={onAction}
        />
      </div>
    </div>
  );
}
