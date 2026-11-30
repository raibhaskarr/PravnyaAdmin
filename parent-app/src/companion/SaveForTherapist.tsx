import { useEffect, useState, type FormEvent } from "react";
import { api, ApiError, type LinkedTherapist } from "../api/client";
import { useT } from "../i18n/context";

// Small modal shown when the parent taps "Save for my therapist" under a Pravnya reply. Picks
// which therapist the question is routed to; skips the picker if only one is linked. Reused from
// Profile for free-form questions too (no context attached in that case).

export function SaveForTherapistModal({
  token,
  kidId,
  question,
  context,
  onSaved,
  onCancel
}: {
  token: string;
  kidId: string;
  question: string;
  context?: string | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const t = useT();
  const [therapists, setTherapists] = useState<LinkedTherapist[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [text, setText] = useState(question);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .listTherapists(token, kidId)
      .then((list) => {
        const active = list.filter((t) => t.status === "ACTIVE");
        setTherapists(active);
        if (active.length === 1) setSelected(active[0].id);
      })
      .catch(() => setTherapists([]));
  }, [token, kidId]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!selected || !text.trim()) return;
    setError("");
    setBusy(true);
    try {
      await api.createTherapistQuestion(token, kidId, { text: text.trim(), context: context ?? null, therapistId: selected });
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
      <form onSubmit={submit} className="flex w-full flex-col gap-3 rounded-t-3xl bg-[var(--pv-surface)] p-5 sm:max-w-md sm:rounded-3xl" aria-label={t("questions.saveTitle")}>
        <h2 className="text-[1.1rem] font-semibold text-[var(--pv-ink)]">{t("questions.saveTitle")}</h2>
        <label className="flex flex-col gap-1 text-sm font-semibold text-[var(--pv-ink)]">
          {t("questions.saveQuestionLabel")}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={1000}
            rows={3}
            className="rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 py-2 text-[0.95rem] font-normal"
            required
          />
        </label>

        {therapists === null ? (
          <p className="text-sm text-[var(--pv-ink-faint)]">{t("common.loading")}</p>
        ) : therapists.length === 0 ? (
          <p className="text-sm text-[var(--pv-ink-soft)]">{t("questions.noTherapistsYet")}</p>
        ) : therapists.length > 1 ? (
          <div className="flex flex-col gap-1 text-sm font-semibold text-[var(--pv-ink)]">
            {t("questions.routeTo")}
            <div className="flex flex-col gap-1.5">
              {therapists.map((th) => (
                <label key={th.id} className="flex items-center gap-2 rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 py-2 text-[0.95rem] font-normal">
                  <input type="radio" name="therapist" checked={selected === th.id} onChange={() => setSelected(th.id)} />
                  <span className="truncate">
                    {th.name} <span className="text-xs text-[var(--pv-ink-faint)]">({th.tenant.name})</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-[var(--pv-ink-soft)]">{t("questions.willRouteTo", { name: therapists[0].name })}</p>
        )}

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <div className="mt-2 flex gap-2">
          <button type="button" onClick={onCancel} className="flex-1 rounded-2xl border border-[var(--pv-border)] px-5 py-3 text-[0.98rem] font-semibold">
            {t("common.cancel")}
          </button>
          <button type="submit" disabled={busy || !selected || !text.trim()} className="flex-1 rounded-2xl bg-[var(--pv-green-700)] px-5 py-3 text-[0.98rem] font-semibold text-white disabled:opacity-50">
            {busy ? t("common.saving") : t("common.save")}
          </button>
        </div>
      </form>
    </div>
  );
}
