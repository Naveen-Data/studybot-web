import { getStats } from './api'
import PageState from './PageState.jsx'
import useResource from './useResource.js'

function Metrics({ rows }) {
  return <dl className="metrics">
    {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>
}

export default function Stats() {
  const { data: stats, loading, error, reload } = useResource(getStats)
  if (!stats) return <PageState loading={loading} error={error && 'Could not load stats.'} onRetry={reload} />

  const retention = Object.entries(stats.retention.by_tag).slice(0, 8)
  const overdue = stats.forecast.find(({ day }) => day.toLowerCase() === 'overdue')?.due ?? 0
  const forecast = stats.forecast.filter(({ day }) => day.toLowerCase() !== 'overdue')

  return (
    <>
      <section className="card">
        <h2>Retention</h2>
        <Metrics rows={[[ '30-day retention', `${stats.retention.retention}%` ], ['Reviews in the last 30 days', stats.retention.reviews]]} />
      </section>
      <section className="card">
        <h2>Deck</h2>
        <Metrics rows={[[ 'Total cards', stats.deck.total ], ['Due', stats.deck.due], ['Suspended', stats.deck.suspended], ['Day streak', stats.streak]]} />
      </section>
      {retention.length > 0 && <section className="card">
        <h2>Retention by tag</h2>
        <Metrics rows={retention.map(([tag, value]) => [tag, `${value.retention}% · ${value.reviews} ${value.reviews === 1 ? 'review' : 'reviews'}`])} />
      </section>}
      <section className="card">
        <h2>Upcoming reviews</h2>
        <Metrics rows={[[ 'Overdue', overdue ]]} />
        <h3>Next 7 days</h3>
        <Metrics rows={forecast.map(({ day, due }) => [day, due])} />
      </section>
    </>
  )
}
