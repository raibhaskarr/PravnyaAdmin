export function SummaryStat({ label, value, detail, tone = "neutral" }: { label: string; value: string | number; detail?: string; tone?: "neutral" | "positive" | "attention" }) {
  return (
    <div className={`summary-stat summary-stat-${tone}`}>
      <span className="summary-stat-label">{label}</span>
      <strong className="summary-stat-value">{value}</strong>
      {detail ? <span className="summary-stat-detail">{detail}</span> : null}
    </div>
  );
}
