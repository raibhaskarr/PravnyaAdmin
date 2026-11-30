import { useState } from "react";
import { api, ApiError } from "../../api/client";
import { useOnboarding } from "../OnboardingContext";
import { OnboardingShell } from "../OnboardingShell";
import { ChoiceChip, PrimaryButton, SkipLink, StepHeading } from "../components";
import { useT } from "../../i18n/context";
import type { TranslationKey } from "../../i18n/en";

// Stable English values stay on the Kid record (self-reported tags) regardless of UI language;
// the chip label is translated at render time.
const THERAPIES: { value: string; labelKey: TranslationKey }[] = [
  { value: "Speech therapy", labelKey: "therapies.speech" },
  { value: "ABA", labelKey: "therapies.aba" },
  { value: "Occupational therapy", labelKey: "therapies.ot" },
  { value: "Physiotherapy", labelKey: "therapies.pt" },
  { value: "Special education", labelKey: "therapies.specialEducation" },
  { value: "Other", labelKey: "therapies.other" }
];

// Self-reported only -- these aren't linked to a real Therapist/centre (none chosen yet), just
// tags on the Kid record (Kid.selfReportedTherapies) for later reference. Skipping saves nothing;
// there's no "empty but confirmed skipped" distinction worth persisting server-side for this field.
export function ChildTherapies() {
  const t = useT();
  const { draft, patchDraft, goNext, skipStep, token, kidId } = useOnboarding();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const firstName = draft.childName.trim().split(" ")[0] || t("common.yourChild");

  function toggle(therapy: string) {
    patchDraft({
      childTherapies: draft.childTherapies.includes(therapy)
        ? draft.childTherapies.filter((x) => x !== therapy)
        : [...draft.childTherapies, therapy],
    });
  }

  async function handleContinue() {
    setError("");
    setSubmitting(true);
    try {
      await api.updateKid(token!, kidId!, { selfReportedTherapies: draft.childTherapies });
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
        <StepHeading title={t("onboarding.childTherapies.title", { name: firstName })} subtitle={t("onboarding.childTherapies.optionalHint")} />
        <div className="flex flex-wrap gap-2.5">
          {THERAPIES.map((th) => (
            <ChoiceChip key={th.value} label={t(th.labelKey)} selected={draft.childTherapies.includes(th.value)} onClick={() => toggle(th.value)} />
          ))}
        </div>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <PrimaryButton type="button" disabled={draft.childTherapies.length === 0 || submitting} onClick={handleContinue}>
          {submitting ? t("onboarding.saving") : t("onboarding.continue")}
        </PrimaryButton>
        <SkipLink onClick={() => skipStep("child-therapies")} />
      </div>
    </OnboardingShell>
  );
}
