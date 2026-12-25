export default function PageState({ loading, error, empty, onRetry }) {
  if (error) return (
    <div className="page-state">
      <p role="alert">{error}</p>
      {onRetry && <button type="button" className="btn-secondary" onClick={onRetry}>Retry</button>}
    </div>
  )
  if (loading) return <div className="page-state" role="status">Loading…</div>
  return empty ? <div className="page-state">{empty}</div> : null
}
