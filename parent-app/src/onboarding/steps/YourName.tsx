import type { FormEvent } from "react";
import { useOnboarding } from "../OnboardingContext";
import { OnboardingShell } from "../OnboardingShell";
import { PrimaryButton, StepHeading, TextField } from "../components";
import { useT } from "../../i18n/context";

export function YourName() {
  const t = useT();
  const { draft, patchDraft, goNext } = useOnboarding();
  const canContinue = draft.parentName.trim().length > 0;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (canContinue) goNext();
  }

  return (
    <OnboardingShell>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <StepHeading title={t("onboarding.yourName.title")} />
        <TextField
          id="parentName"
          label={t("auth.yourName")}
          autoFocus
          autoComplete="name"
          value={draft.parentName}
          onChange={(e) => patchDraft({ parentName: e.target.value })}
        />
        <PrimaryButton type="submit" disabled={!canContinue}>
          {t("onboarding.continue")}
        </PrimaryButton>
      </form>
    </OnboardingShell>
  );
}
