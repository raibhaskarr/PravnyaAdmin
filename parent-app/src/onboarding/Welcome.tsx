import mark from "../brand/mark.svg";
import { useLanguage, type Lang } from "../i18n/context";
import { PrimaryButton } from "./components";

// The real first-impression moment -- modeled on Pravnya's actual splash screen composition
// (mark, bold wordmark, tagline) rather than just a small logo tucked into a header. This screen
// sits outside the tracked onboarding step sequence on purpose: no progress bar, no back target,
// it's a threshold, not a question.
//
// A small language chip sits in the top-right so a Hindi-first parent can switch before even
// tapping Get started. Post-sign-in the full picker lives on Profile -> Account.
export function Welcome({ onStart, onSignIn }: { onStart: () => void; onSignIn: () => void }) {
  const { t, lang, setLang } = useLanguage();
  const next: Lang = lang === "hi" ? "en" : "hi";
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center gap-7 bg-[var(--pv-bg)] px-6 text-center">
      <button
        type="button"
        onClick={() => setLang(next)}
        aria-label={t("auth.language")}
        className="absolute right-4 top-4 rounded-full border border-[var(--pv-border)] bg-[var(--pv-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--pv-ink-soft)]"
      >
        {t(next === "en" ? "auth.language.en" : "auth.language.hi")}
      </button>
      <img src={mark} alt="Pravnya" className="h-24 w-24" />
      <div className="w-full max-w-xs">
        <h1 className="text-[2rem] font-bold text-[var(--pv-green-900)]">Pravnya</h1>
        <p className="mt-2 text-[1.1rem] leading-relaxed text-[var(--pv-ink-soft)] text-balance">
          {t("welcome.tagline")}
        </p>
      </div>
      <div className="w-full max-w-xs">
        <PrimaryButton type="button" onClick={onStart}>
          {t("welcome.getStarted")}
        </PrimaryButton>
        <button
          type="button"
          onClick={onSignIn}
          className="mt-3 w-full text-center text-[0.95rem] font-medium text-[var(--pv-ink-faint)] hover:text-[var(--pv-ink-soft)]"
        >
          {t("welcome.alreadyHaveAccount")}
        </button>
      </div>
    </div>
  );
}
