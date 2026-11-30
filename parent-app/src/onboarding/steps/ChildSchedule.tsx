import { useState } from "react";
import { api, ApiError } from "../../api/client";
import { useOnboarding } from "../OnboardingContext";
import { OnboardingShell } from "../OnboardingShell";
import { ChoiceChip, PrimaryButton, SkipLink, StepHeading } from "../components";
import { useT } from "../../i18n/context";
import type { TranslationKey } from "../../i18n/en";

const DAYS: { value: string; labelKey: TranslationKey }[] = [
  { value: "Mon", labelKey: "days.mon" },
  { value: "Tue", labelKey: "days.tue" },
  { value: "Wed", labelKey: "days.wed" },
  { value: "Thu", labelKey: "days.thu" },
  { value: "Fri", labelKey: "days.fri" },
  { value: "Sat", labelKey: "days.sat" },
  { value: "Sun", labelKey: "days.sun" }
];

// Deliberately shallow: just which days, no per-therapy times. That level of detail belongs to
// a real Schedule screen later, not onboarding -- asking for it here would turn one quick screen
// into a form. Same self-reported-only storage as Therapies (Kid.selfReportedScheduleDays).
export function ChildSchedule() {
  const t = useT();
  const { draft, patchDraft, goNext, skipStep, token, kidId } = useOnboarding();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const firstName = draft.childName.trim().split(" ")[0] || t("common.yourChild");

  function toggle(day: string) {
    patchDraft({
      childScheduleDays: draft.childScheduleDays.includes(day)
        ? draft.childScheduleDays.filter((d) => d !== day)
        : [...draft.childScheduleDays, day],
    });
  }

  async function handleContinue() {
    setError("");
    setSubmitting(true);
    try {
      await api.updateKid(token!, kidId!, { selfReportedScheduleDays: draft.childScheduleDays });
      goNext();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save that. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <OnboardingShell>
      <div className="flex flex-col gap-5">
        <StepHeading title={t("onboarding.childSchedule.title", { name: firstName })} subtitle={t("onboarding.childSchedule.optionalHint")} />
        <div className="flex flex-wrap gap-2.5">
          {DAYS.map((d) => (
            <ChoiceChip key={d.value} label={t(d.labelKey)} selected={draft.childScheduleDays.includes(d.value)} onClick={() => toggle(d.value)} />
          ))}
        </div>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <PrimaryButton type="button" disabled={draft.childScheduleDays.length === 0 || submitting} onClick={handleContinue}>
          {submitting ? t("onboarding.saving") : t("onboarding.continue")}
        </PrimaryButton>
        <SkipLink onClick={() => skipStep("child-schedule")} />
      </div>
    </OnboardingShell>
  );
}
