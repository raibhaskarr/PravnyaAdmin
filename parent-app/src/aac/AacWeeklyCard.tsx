import { useEffect, useState } from "react";
import { api } from "../api/client";

// Shown on parent Home once the child has started using the board: a one-line summary, top words
// tapped, a 7-day bar chart, and (expandable) pages visited + a few cells the child hasn't tried.
// Hidden when there's nothing yet (no board, zero taps).

type Stats = {
  perDay: { date: string; words: number }[];
  totals: { words: number; activeDays: number; windowDays: number };
  topWords: { label: string; count: number }[];
  pagesVisited: { pageId: string; name: string; words: number }[];
  neverTapped: { label: string; pageName: string }[];
};

export function AacWeeklyCard({ token, kidId, kidName }: { token: string; kidId: string; kidName: string }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [showMore, setShowMore] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve(api.getAacStats(token, kidId))
      .then((r) => {
        if (cancelled) return;
        if (!r?.stats || r.stats.totals.words === 0) return setStats(null);
        setStats({
          perDay: r.stats.perDay,
          totals: r.stats.totals,
          topWords: r.stats.topWords.map((w) => ({ label: w.label, count: w.count })),
          pagesVisited: r.stats.pagesVisited,
          neverTapped: r.stats.neverTapped.map((c) => ({ label: c.label, pageName: c.pageName })),
        });
      })
      .catch(() => setStats(null));
    return () => { cancelled = true; };
  }, [token, kidId]);

  if (!stats) return null;

  const topWords = stats.topWords.slice(0, 5);
  const peakDay = stats.perDay.reduce((max, d) => (d.words > max ? d.words : max), 0);

  return (
    <div className="flex w-full flex-col gap-3 rounded-2xl border border-[var(--pv-border)] bg-[var(--pv-surface)] p-4">
      <div className="flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--pv-green-100)] text-sm">🗣️</span>
        <span className="text-sm font-medium text-[var(--pv-ink-faint)]">{kidName}'s week on the board</span>
      </div>

      <p className="text-[0.98rem] text-[var(--pv-ink)]">
        {kidName} said <strong>{stats.totals.words}</strong> word{stats.totals.words === 1 ? "" : "s"} across <strong>{stats.totals.activeDays}</strong> day{stats.totals.activeDays === 1 ? "" : "s"}.
      </p>

      {topWords.length ? (
        <div className="flex flex-wrap gap-1.5">
          {topWords.map((w) => (
            <span key={w.label} className="rounded-full bg-[var(--pv-green-100)] px-2.5 py-1 text-xs font-semibold text-[var(--pv-ink)]">
              {w.label} · {w.count}
            </span>
          ))}
        </div>
      ) : null}

      {peakDay > 0 ? (
        <div>
          <p className="mb-1 text-[0.72rem] uppercase tracking-[0.06em] text-[var(--pv-ink-faint)]">Taps per day</p>
          <div className="flex items-end gap-1.5" aria-label="Daily tap counts for the last seven days">
            {stats.perDay.map((d) => {
              const h = Math.max(4, Math.round((d.words / peakDay) * 36));
              const label = new Date(d.date).toLocaleDateString(undefined, { weekday: "short" });
              return (
                <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t-sm bg-[var(--pv-green-500)]"
                    style={{ height: `${h}px`, opacity: d.words > 0 ? 1 : 0.2 }}
                    aria-label={`${label}: ${d.words}`}
                    title={`${label}: ${d.words}`}
                  />
                  <span className="text-[0.65rem] text-[var(--pv-ink-faint)]">{label[0]}</span>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {(stats.pagesVisited.length > 0 || stats.neverTapped.length > 0) ? (
        <button
          type="button"
          onClick={() => setShowMore((v) => !v)}
          className="text-left text-xs font-semibold text-[var(--pv-green-700)]"
        >
          {showMore ? "Hide details" : "See pages & quiet cells"}
        </button>
      ) : null}

      {showMore ? (
        <div className="flex flex-col gap-3 border-t border-[var(--pv-border)] pt-3">
          {stats.pagesVisited.length ? (
            <div>
              <p className="mb-1.5 text-[0.72rem] uppercase tracking-[0.06em] text-[var(--pv-ink-faint)]">Pages visited this week</p>
              <div className="flex flex-wrap gap-1.5">
                {stats.pagesVisited.map((p) => (
                  <span key={p.pageId} className="rounded-full border border-[var(--pv-border)] bg-[var(--pv-bg)] px-2.5 py-1 text-xs text-[var(--pv-ink)]">
                    {p.name} · {p.words}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
          {stats.neverTapped.length ? (
            <div>
              <p className="mb-1.5 text-[0.72rem] uppercase tracking-[0.06em] text-[var(--pv-ink-faint)]">Cells {kidName} hasn't tried yet</p>
              <div className="flex flex-wrap gap-1.5">
                {stats.neverTapped.slice(0, 8).map((c, i) => (
                  <span key={`${c.label}-${i}`} className="rounded-full border border-dashed border-[var(--pv-border)] px-2.5 py-1 text-xs text-[var(--pv-ink-faint)]">
                    {c.label}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
