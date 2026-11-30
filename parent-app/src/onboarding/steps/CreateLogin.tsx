import { useState, type FormEvent } from "react";
import { useOnboarding } from "../OnboardingContext";
import { OnboardingShell } from "../OnboardingShell";
import { PrimaryButton, StepHeading, TextField } from "../components";
import { useT } from "../../i18n/context";

export function CreateLogin() {
  const t = useT();
  const { draft, patchDraft, goNext } = useOnboarding();
  const [touched, setTouched] = useState(false);

  const emailValid = /\S+@\S+\.\S+/.test(draft.email);
  const passwordValid = draft.password.length >= 8;
  const canContinue = emailValid && passwordValid;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (canContinue) goNext();
  }

  return (
    <OnboardingShell>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <StepHeading title={t("onboarding.login.title")} subtitle={t("onboarding.login.subtitle")} />
        <TextField
          id="email"
          label={t("auth.email")}
          type="email"
          autoComplete="email"
          autoFocus
          value={draft.email}
          onChange={(e) => patchDraft({ email: e.target.value })}
        />
        {touched && !emailValid ? <p className="text-sm text-red-600">{t("onboarding.login.emailInvalid")}</p> : null}
        <TextField
          id="password"
          label={t("auth.password")}
          type="password"
          autoComplete="new-password"
          value={draft.password}
          onChange={(e) => patchDraft({ password: e.target.value })}
        />
        {touched && !passwordValid ? <p className="text-sm text-red-600">{t("onboarding.login.passwordTooShort")}</p> : null}
        <PrimaryButton type="submit" disabled={!canContinue}>
          {t("onboarding.continue")}
        </PrimaryButton>
      </form>
    </OnboardingShell>
  );
}
