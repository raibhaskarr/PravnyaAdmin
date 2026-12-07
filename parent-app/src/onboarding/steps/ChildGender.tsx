import { useState } from "react";
import { api, ApiError } from "../../api/client";
import { useOnboarding } from "../OnboardingContext";
import { OnboardingShell } from "../OnboardingShell";
import { ChoiceChip, PrimaryButton, SkipLink, StepHeading } from "../components";
import { useT } from "../../i18n/context";
import type { TranslationKey } from "../../i18n/en";

// Options store their canonical English value so downstream features (tagging, admin views) see a
// stable string; the label on screen is translated via the labelKey mapping.
const OPTIONS: { value: string; labelKey: TranslationKey }[] = [
  { value: "Male", labelKey: "onboarding.childGender.male" },
  { value: "Female", labelKey: "onboarding.childGender.female" },
  { value: "Non-binary", labelKey: "onboarding.childGender.nonBinary" },
  { value: "Prefer not to say", labelKey: "onboarding.childGender.preferNotToSay" }
];

// The actual "create the kid" call happens here, not at the child-dob step -- gender is the last
// field the create endpoint itself accepts; Therapies/Schedule right after this both PATCH the
// kid this step creates (that's why kidId gets stored here, not just the create confirmation).
export function ChildGender() {
  const t = useT();
  const { draft, patchDraft, goNext, skipStep, token, kidId, setKidId } = useOnboarding();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const firstName = draft.childName.trim().split(" ")[0] || t("common.yourChild");

  async function createKid(gender: string | null) {
    setError("");
    setSubmitting(true);
    try {
      if (kidId) {
        // Going back during onboarding must update the existing child, not create a second one.
        // Skipping after a child already exists leaves its previously selected gender unchanged.
        if (gender) await api.updateKid(token!, kidId, { gender });
      } else {
        const kid = await api.createFirstKid(token!, {
          name: draft.childName,
          dob: new Date(draft.childDob).toISOString(),
          ...(gender ? { gender } : {})
        });
        setKidId(kid.id);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save that. Try again.");
      setSubmitting(false);
      return false;
    }
    setSubmitting(false);
    return true;
  }

  async function handleContinue() {
    if (await createKid(draft.childGender)) goNext();
  }

  async function handleSkip() {
    if (await createKid(null)) skipStep("child-gender");
  }

  return (
    <OnboardingShell>
      <div className="flex flex-col gap-5">
        <StepHeading title={t("onboarding.childGender.title", { name: firstName })} subtitle={t("onboarding.childGender.optionalHint")} />
        <div className="flex flex-wrap gap-2.5">
          {OPTIONS.map((opt) => (
            <ChoiceChip key={opt.value} label={t(opt.labelKey)} selected={draft.childGender === opt.value} onClick={() => patchDraft({ childGender: opt.value })} />
          ))}
        </div>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <PrimaryButton type="button" disabled={!draft.childGender || submitting} onClick={handleContinue}>
          {submitting ? t("onboarding.saving") : t("onboarding.continue")}
        </PrimaryButton>
        <SkipLink onClick={handleSkip} />
      </div>
    </OnboardingShell>
  );
}
