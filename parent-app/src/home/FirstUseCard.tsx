import { useT } from "../i18n/context";

export function FirstUseCard({
  kidName,
  hasGoals,
  onOpenAac,
  onMakeSchedule,
  onOpenActivities,
  onLogMoment,
  onOpenGoals,
  onDismiss
}: {
  kidName: string;
  hasGoals: boolean;
  onOpenAac: () => void;
  onMakeSchedule: () => void;
  onOpenActivities: () => void;
  onLogMoment: () => void;
  onOpenGoals: () => void;
  onDismiss: () => void;
}) {
  const t = useT();

  return (
    <section aria-labelledby="first-use-title" className="rounded-2xl border border-[var(--pv-green-100)] bg-[var(--pv-surface)] p-5 shadow-sm">
      <div className="mb-3 flex items-start gap-3">
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[var(--pv-green-100)] text-xl" aria-hidden="true">
          🌱
        </span>
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--pv-green-700)]">{t("home.firstUse.eyebrow")}</p>
          <h2 id="first-use-title" className="mt-1 text-lg font-semibold text-[var(--pv-ink)]">
            {hasGoals ? t("home.firstUse.withGoals.title", { kidName }) : t("home.firstUse.noGoals.title", { kidName })}
          </h2>
        </div>
      </div>

      <p className="text-[0.96rem] leading-relaxed text-[var(--pv-ink-soft)]">
        {hasGoals ? t("home.firstUse.withGoals.body", { kidName }) : t("home.firstUse.noGoals.body", { kidName })}
      </p>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {hasGoals ? (
          <>
            <button
              type="button"
              onClick={onOpenActivities}
              className="rounded-xl bg-[var(--pv-green-700)] px-4 py-3 text-left text-sm font-semibold text-white transition hover:opacity-90"
            >
              {t("home.firstUse.withGoals.activities")}
            </button>
            <button
              type="button"
              onClick={onLogMoment}
              className="rounded-xl border border-[var(--pv-border)] px-4 py-3 text-left text-sm font-semibold text-[var(--pv-green-700)] transition hover:bg-[var(--pv-green-100)]/50"
            >
              {t("home.firstUse.withGoals.log")}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onOpenAac}
              className="rounded-xl bg-[var(--pv-green-700)] px-4 py-3 text-left text-sm font-semibold text-white transition hover:opacity-90"
            >
              🗣️ {t("home.firstUse.noGoals.aac")}
            </button>
            <button
              type="button"
              onClick={onMakeSchedule}
              className="rounded-xl border border-[var(--pv-border)] px-4 py-3 text-left text-sm font-semibold text-[var(--pv-green-700)] transition hover:bg-[var(--pv-green-100)]/50"
            >
              🧩 {t("home.firstUse.noGoals.schedule")}
            </button>
          </>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--pv-ink-faint)]">
        {!hasGoals ? (
          <button type="button" onClick={onOpenGoals} className="font-semibold text-[var(--pv-green-700)] hover:underline">
            {t("home.firstUse.noGoals.iep")}
          </button>
        ) : null}
        <span>{hasGoals ? t("home.firstUse.withGoals.note") : t("home.firstUse.noGoals.note")}</span>
        <button type="button" onClick={onDismiss} className="font-medium text-[var(--pv-ink-soft)] hover:text-[var(--pv-ink)]">
          {t("home.firstUse.notNow")}
        </button>
      </div>
    </section>
  );
}
