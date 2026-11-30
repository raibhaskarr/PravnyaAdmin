import { useOnboarding } from "../OnboardingContext";
import { OnboardingShell } from "../OnboardingShell";
import { PrimaryButton, StepHeading, TextField } from "../components";
import { useT } from "../../i18n/context";

export function ChildName() {
  const t = useT();
  const { draft, patchDraft, goNext } = useOnboarding();
  const canContinue = draft.childName.trim().length > 0;

  return (
    <OnboardingShell>
      <div className="flex flex-col gap-5">
        <StepHeading title={t("onboarding.childName.title")} subtitle={t("onboarding.childName.hint")} />
        <TextField id="childName" label={t("auth.childName")} autoFocus value={draft.childName} onChange={(e) => patchDraft({ childName: e.target.value })} />
        <PrimaryButton type="button" disabled={!canContinue} onClick={goNext}>
          {t("onboarding.continue")}
        </PrimaryButton>
      </div>
    </OnboardingShell>
  );
}
