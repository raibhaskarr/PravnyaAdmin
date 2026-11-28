import { useState } from "react";
import { api, ApiError, type Goal, type GoalItemEvidence, type UpdateEvidenceInput } from "../api/client";
import { ChoiceChip, PrimaryButton } from "../onboarding/components";

// Inline edit for an entry the parent already logged. Same pickers as LogEvidenceForm (so what you
// can fix matches what you can set) minus the item picker -- an entry's goal item is immutable; a
// typo in the result is far more common than "wrong item".

const OUTCOMES: { value: string; label: string }[] = [
  { value: "CORRECT", label: "Did it independently" },
  { value: "PARTIAL", label: "Needed a little help" },
  { value: "ATTEMPTED", label: "Gave it a try" },
  { value: "INCORRECT", label: "Not yet" },
  { value: "NOT_OBSERVED", label: "Didn't get a chance" }
];

const SUPPORT_LEVELS: { value: string; label: string }[] = [
  { value: "INDEPENDENT", label: "Independent" },
  { value: "VISUAL_PROMPT", label: "Visual prompt" },
  { value: "VERBAL_PROMPT", label: "Verbal prompt" },
  { value: "GESTURAL_PROMPT", label: "Gestural prompt" },
  { value: "PHYSICAL_PROMPT", label: "Physical prompt" },
  { value: "PARTIAL_ASSISTANCE", label: "Partial assistance" },
  { value: "FULL_ASSISTANCE", label: "Full assistance" }
];

const MODALITIES: { value: string; label: string }[] = [
  { value: "VERBAL", label: "Verbal" },
  { value: "MANUAL_SIGN", label: "Signed" },
  { value: "AAC", label: "AAC" },
  { value: "WRITTEN", label: "Written" },
  { value: "GESTURAL", label: "Gestural" },
  { value: "NOT_APPLICABLE", label: "N/A" }
];

function dateInputValue(iso: string | null): string {
  if (!iso) return new Date().toISOString().slice(0, 10);
  return new Date(iso).toISOString().slice(0, 10);
}

export function EditEvidenceForm({
  goal,
  entry,
  token,
  kidId,
  onSaved,
  onDeleted,
  onCancel
}: {
  goal: Goal;
  entry: GoalItemEvidence;
  token: string;
  kidId: string;
  onSaved: () => void;
  onDeleted: () => void;
  onCancel: () => void;
}) {
  const [logDate, setLogDate] = useState(dateInputValue(entry.logDate));
  const [outcome, setOutcome] = useState(entry.outcome);
  const [supportLevel, setSupportLevel] = useState(entry.supportLevel);
  const [modality, setModality] = useState(entry.modality);
  const [measurementValue, setMeasurementValue] = useState(entry.measurementValue?.toString() ?? "");
  const [measurementUnit, setMeasurementUnit] = useState(entry.measurementUnit ?? "times");
  const [durationMin, setDurationMin] = useState(entry.measurementValue != null ? Math.floor(entry.measurementValue / 60).toString() : "");
  const [durationSec, setDurationSec] = useState(entry.measurementValue != null ? Math.floor(entry.measurementValue % 60).toString() : "");
  const [measurementBoolean, setMeasurementBoolean] = useState<boolean | null>(entry.measurementBoolean);
  const [measurementText, setMeasurementText] = useState(entry.measurementText ?? "");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const measurementType = goal.canonicalSkill.measurementType;

  async function handleSave() {
    setError("");
    setSaving(true);
    try {
      const input: UpdateEvidenceInput = {
        logDate: new Date(logDate).toISOString(),
        outcome,
        supportLevel,
        modality,
        measurementValue:
          measurementType === "DURATION"
            ? Number(durationMin || 0) * 60 + Number(durationSec || 0) || null
            : measurementValue !== ""
              ? Number(measurementValue)
              : null,
        measurementUnit: measurementType === "FREQUENCY" ? measurementUnit : measurementType === "DURATION" ? "seconds" : null,
        measurementBoolean: measurementType === "YES_NO" ? measurementBoolean : null,
        measurementText: measurementType === "FREE_OBSERVATION" ? measurementText.trim() || null : null
      };
      await api.updateEvidence(token, kidId, entry.id, input);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save the change. Try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this entry? This can't be undone.")) return;
    setError("");
    setDeleting(true);
    try {
      await api.deleteEvidence(token, kidId, entry.id);
      onDeleted();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't delete that. Try again.");
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[var(--pv-green-500)] bg-[var(--pv-surface)] p-4">
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-[var(--pv-ink-soft)]">Date</span>
        <input
          type="date"
          value={logDate}
          onChange={(e) => setLogDate(e.target.value)}
          className="w-full rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 py-2 text-[0.95rem] outline-none focus:border-[var(--pv-green-500)]"
        />
      </label>

      <div>
        <p className="mb-1.5 text-sm font-medium text-[var(--pv-ink-soft)]">Result</p>
        <div className="flex flex-wrap gap-2">
          {OUTCOMES.map((o) => (
            <ChoiceChip key={o.value} label={o.label} selected={outcome === o.value} onClick={() => setOutcome(o.value)} />
          ))}
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium text-[var(--pv-ink-soft)]">Support given</p>
        <div className="flex flex-wrap gap-2">
          {SUPPORT_LEVELS.map((s) => (
            <ChoiceChip key={s.value} label={s.label} selected={supportLevel === s.value} onClick={() => setSupportLevel(s.value)} />
          ))}
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium text-[var(--pv-ink-soft)]">Modality</p>
        <div className="flex flex-wrap gap-2">
          {MODALITIES.map((m) => (
            <ChoiceChip key={m.value} label={m.label} selected={modality === m.value} onClick={() => setModality(m.value)} />
          ))}
        </div>
      </div>

      {measurementType === "FREQUENCY" ? (
        <div className="flex gap-3">
          <label className="flex-1">
            <span className="mb-1.5 block text-sm font-medium text-[var(--pv-ink-soft)]">How many times</span>
            <input
              type="number"
              min="0"
              value={measurementValue}
              onChange={(e) => setMeasurementValue(e.target.value)}
              className="w-full rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 py-2 text-[0.95rem] outline-none focus:border-[var(--pv-green-500)]"
            />
          </label>
          <label className="flex-1">
            <span className="mb-1.5 block text-sm font-medium text-[var(--pv-ink-soft)]">Unit</span>
            <input
              value={measurementUnit}
              onChange={(e) => setMeasurementUnit(e.target.value)}
              className="w-full rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 py-2 text-[0.95rem] outline-none focus:border-[var(--pv-green-500)]"
            />
          </label>
        </div>
      ) : null}

      {measurementType === "DURATION" ? (
        <div className="flex gap-3">
          <label className="flex-1">
            <span className="mb-1.5 block text-sm font-medium text-[var(--pv-ink-soft)]">Minutes</span>
            <input
              type="number"
              min="0"
              value={durationMin}
              onChange={(e) => setDurationMin(e.target.value)}
              className="w-full rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 py-2 text-[0.95rem] outline-none focus:border-[var(--pv-green-500)]"
            />
          </label>
          <label className="flex-1">
            <span className="mb-1.5 block text-sm font-medium text-[var(--pv-ink-soft)]">Seconds</span>
            <input
              type="number"
              min="0"
              max="59"
              value={durationSec}
              onChange={(e) => setDurationSec(e.target.value)}
              className="w-full rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 py-2 text-[0.95rem] outline-none focus:border-[var(--pv-green-500)]"
            />
          </label>
        </div>
      ) : null}

      {measurementType === "PERCENTAGE" || measurementType === "RATING" ? (
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-[var(--pv-ink-soft)]">
            {measurementType === "PERCENTAGE" ? "Percentage correct" : "Rating (1-5)"}
          </span>
          <input
            type="number"
            min={measurementType === "PERCENTAGE" ? "0" : "1"}
            max={measurementType === "PERCENTAGE" ? "100" : "5"}
            value={measurementValue}
            onChange={(e) => setMeasurementValue(e.target.value)}
            className="w-full rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 py-2 text-[0.95rem] outline-none focus:border-[var(--pv-green-500)]"
          />
        </label>
      ) : null}

      {measurementType === "YES_NO" ? (
        <div>
          <p className="mb-1.5 text-sm font-medium text-[var(--pv-ink-soft)]">Completed?</p>
          <div className="flex gap-2">
            <ChoiceChip label="Yes" selected={measurementBoolean === true} onClick={() => setMeasurementBoolean(true)} />
            <ChoiceChip label="Not yet" selected={measurementBoolean === false} onClick={() => setMeasurementBoolean(false)} />
          </div>
        </div>
      ) : null}

      {measurementType === "FREE_OBSERVATION" ? (
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-[var(--pv-ink-soft)]">What happened</span>
          <input
            value={measurementText}
            onChange={(e) => setMeasurementText(e.target.value)}
            placeholder="Short note"
            className="w-full rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 py-2 text-[0.95rem] outline-none focus:border-[var(--pv-green-500)]"
          />
        </label>
      ) : null}

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex items-center gap-2">
        <div className="flex-1">
          <PrimaryButton type="button" disabled={saving || deleting} onClick={handleSave}>
            {saving ? "Saving..." : "Save change"}
          </PrimaryButton>
        </div>
        <button type="button" onClick={onCancel} disabled={saving || deleting} className="rounded-2xl px-3 text-[0.9rem] font-medium text-[var(--pv-ink-faint)] hover:text-[var(--pv-ink-soft)]">
          Cancel
        </button>
        <button type="button" onClick={handleDelete} disabled={saving || deleting} className="rounded-2xl px-3 text-[0.9rem] font-medium text-red-600 hover:text-red-700">
          {deleting ? "Deleting..." : "Delete"}
        </button>
      </div>
    </div>
  );
}
