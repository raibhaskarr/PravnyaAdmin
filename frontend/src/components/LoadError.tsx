export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="callout" role="alert">
      <p style={{ marginTop: 0 }}>{message}</p>
      <button type="button" className="btn btn-secondary" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
