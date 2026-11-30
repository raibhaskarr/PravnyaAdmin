import { useState } from "react";
import { api, ApiError, type ParentProfile } from "../api/client";
import { ChoiceChip, PrimaryButton } from "../onboarding/components";
import { useT } from "../i18n/context";
import type { TranslationKey } from "../i18n/en";

type Kid = NonNullable<ParentProfile["kids"]>[number];

export type NudgeType = "therapies" | "schedule" | "gender";

// Only ONE nudge shows at a time (the sketch from the original Home planning pass), ranked by
// what actually unlocks the most value first -- therapies/schedule help tag things correctly
// later, gender is the least consequential gap. IEP/goals (the biggest gap) deliberately isn't in
// this rotation -- that needs the full extract-and-review flow from onboarding's IEP step, which
// doesn't fit a quick nudge card; it stays a later, separate piece of work.
export function computeNudge(kid: Kid): NudgeType | null {
  if (kid.selfReportedTherapies.length === 0) return "therapies";
  if (kid.selfReportedScheduleDays.length === 0) return "schedule";
  if (!kid.gender) return "gender";
  return null;
}

// Stable English option values go to the server; the rendered label is translated via labelKey.
const THERAPIES: { value: string; labelKey: TranslationKey }[] = [
  { value: "Speech therapy", labelKey: "therapies.speech" },
  { value: "ABA", labelKey: "therapies.aba" },
  { value: "Occupational therapy", labelKey: "therapies.ot" },
  { value: "Physiotherapy", labelKey: "therapies.pt" },
  { value: "Special education", labelKey: "therapies.specialEducation" },
  { value: "Other", labelKey: "therapies.other" }
];
const DAYS: { value: string; labelKey: TranslationKey }[] = [
  { value: "Mon", labelKey: "days.mon" },
  { value: "Tue", labelKey: "days.tue" },
  { value: "Wed", labelKey: "days.wed" },
  { value: "Thu", labelKey: "days.thu" },
  { value: "Fri", labelKey: "days.fri" },
  { value: "Sat", labelKey: "days.sat" },
  { value: "Sun", labelKey: "days.sun" }
];
const GENDERS: { value: string; labelKey: TranslationKey }[] = [
  { value: "Male", labelKey: "onboarding.childGender.male" },
  { value: "Female", labelKey: "onboarding.childGender.female" },
  { value: "Non-binary", labelKey: "onboarding.childGender.nonBinary" },
  { value: "Prefer not to say", labelKey: "onboarding.childGender.preferNotToSay" }
];

type NudgeCopy = { titleKey: TranslationKey; subtitleKey: TranslationKey; options: { value: string; labelKey: TranslationKey }[]; multi: boolean };
const COPY: Record<NudgeType, NudgeCopy> = {
  therapies: { titleKey: "nudges.therapies.title", subtitleKey: "nudges.therapies.subtitle", options: THERAPIES, multi: true },
  schedule: { titleKey: "nudges.schedule.title", subtitleKey: "nudges.schedule.subtitle", options: DAYS, multi: true },
  gender: { titleKey: "nudges.gender.title", subtitleKey: "nudges.gender.subtitle", options: GENDERS, multi: false }
};

export function NudgeCard({
  type,
  kidId,
  kidName,
  token,
  onResolved,
  onDismiss
}: {
  type: NudgeType;
  kidId: string;
  kidName: string;
  token: string;
  onResolved: () => void;
  onDismiss: () => void;
}) {
  const t = useT();
  const copy = COPY[type];
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function toggle(option: string) {
    if (copy.multi) {
      setSelected((prev) => (prev.includes(option) ? prev.filter((o) => o !== option) : [...prev, option]));
    } else {
      setSelected([option]);
    }
  }

  async function handleSave() {
    setError("");
    setSaving(true);
    try {
      if (type === "therapies") await api.updateKid(token, kidId, { selfReportedTherapies: selected });
      else if (type === "schedule") await api.updateKid(token, kidId, { selfReportedScheduleDays: selected });
      else await api.updateKid(token, kidId, { gender: selected[0] });
      onResolved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save that. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[var(--pv-border)] bg-[var(--pv-surface)] p-4">
      <div className="mb-1 flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--pv-green-100)] text-sm">🤖</span>
        <span className="text-sm font-medium text-[var(--pv-ink-faint)]">{t("nudges.pravnya")}</span>
      </div>
      <p className="mb-1 text-[1rem] font-medium text-[var(--pv-ink)]">{t(copy.titleKey, { name: kidName })}</p>
      <p className="mb-3 text-sm text-[var(--pv-ink-faint)]">{t(copy.subtitleKey)}</p>
      <div className="mb-4 flex flex-wrap gap-2">
        {copy.options.map((opt) => (
          <ChoiceChip key={opt.value} label={t(opt.labelKey)} selected={selected.includes(opt.value)} onClick={() => toggle(opt.value)} />
        ))}
      </div>
      {error ? <p className="mb-2 text-sm text-red-600">{error}</p> : null}
      <div className="flex gap-2">
        <div className="flex-1">
          <PrimaryButton type="button" disabled={selected.length === 0 || saving} onClick={handleSave}>
            {saving ? t("common.saving") : t("common.save")}
          </PrimaryButton>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-2xl px-4 text-[0.95rem] font-medium text-[var(--pv-ink-faint)] transition hover:text-[var(--pv-ink-soft)]"
        >
          {t("common.notNow")}
        </button>
      </div>
    </div>
  );
}
