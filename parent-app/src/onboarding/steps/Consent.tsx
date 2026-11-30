import { useState } from "react";
import { api, ApiError } from "../../api/client";
import { useOnboarding } from "../OnboardingContext";
import { OnboardingShell } from "../OnboardingShell";
import { PrimaryButton, StepHeading } from "../components";
import { useT } from "../../i18n/context";

// Never pre-checked -- a parent must actively tick this. Kept as its own screen (not bundled
// onto CreateLogin) so it's a clear, unhurried moment, even though combining it there would also
// be defensible; the checkbox itself stays a single clickable label per standard consent-UX
// guidance, not a wall of legal text.
export function Consent() {
  const t = useT();
  const { draft, patchDraft, goNext } = useOnboarding();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function handleContinue() {
    setError("");
    setSending(true);
    try {
      await api.sendVerificationCode(draft.email);
      goNext();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't send a verification code. Try again.");
    } finally {
      setSending(false);
    }
  }

  // Splice the Privacy Policy link into the translated consent sentence. The {privacyPolicy}
  // placeholder is the one spot where the link lives, regardless of language.
  const checkboxCopy = t("onboarding.consent.checkbox", { privacyPolicy: "__LINK__" }).split("__LINK__");
  const privacyLabel = t("onboarding.consent.privacyPolicy");

  return (
    <OnboardingShell>
      <div className="flex flex-col gap-6">
        <StepHeading title={t("onboarding.consent.title")} subtitle={t("onboarding.consent.intro")} />
        <label className="flex items-start gap-3 rounded-2xl border border-[var(--pv-border)] bg-[var(--pv-surface)] p-4">
          <input
            type="checkbox"
            checked={draft.consentAccepted}
            onChange={(e) => patchDraft({ consentAccepted: e.target.checked })}
            className="mt-0.5 h-5 w-5 flex-shrink-0 accent-[var(--pv-green-700)]"
            aria-label="Confirm parent or guardian consent"
          />
          <span className="text-[1rem] leading-relaxed text-[var(--pv-ink)]">
            {checkboxCopy[0]}
            <a href="https://pravnya.com/privacy" target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--pv-green-700)] underline">
              {privacyLabel}
            </a>
            {checkboxCopy[1] ?? ""}
          </span>
        </label>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <PrimaryButton type="button" disabled={!draft.consentAccepted || sending} onClick={handleContinue}>
          {sending ? t("onboarding.consent.sendingCode") : t("onboarding.continue")}
        </PrimaryButton>
      </div>
    </OnboardingShell>
  );
}
