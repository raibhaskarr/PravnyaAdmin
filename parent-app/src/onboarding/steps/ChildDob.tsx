import { useOnboarding } from "../OnboardingContext";
import { OnboardingShell } from "../OnboardingShell";
import { PrimaryButton, StepHeading, TextField } from "../components";
import { useT } from "../../i18n/context";

export function ChildDob() {
  const t = useT();
  const { draft, patchDraft, goNext } = useOnboarding();
  const canContinue = draft.childDob.length === 10;
  const firstName = draft.childName.trim().split(" ")[0] || t("common.yourChild");

  return (
    <OnboardingShell>
      <div className="flex flex-col gap-5">
        <StepHeading title={t("onboarding.childDob.title", { name: firstName })} />
        <TextField
          id="childDob"
          label={t("auth.childDob")}
          type="date"
          autoFocus
          max={new Date().toISOString().slice(0, 10)}
          value={draft.childDob}
          onChange={(e) => patchDraft({ childDob: e.target.value })}
        />
        <PrimaryButton type="button" disabled={!canContinue} onClick={goNext}>
          {t("onboarding.continue")}
        </PrimaryButton>
      </div>
    </OnboardingShell>
  );
}
