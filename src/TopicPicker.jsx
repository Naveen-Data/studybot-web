import { getTopics } from './api'
import PageState from './PageState.jsx'
import useResource from './useResource.js'

export default function TopicPicker({ value, onChange, count = 'total' }) {
  const { data: topics, loading, error, reload } = useResource(getTopics)
  const label = count === 'due' ? 'Due by topic' : 'Browse by topic'
  return (
    <fieldset className="topic-picker">
      <legend>{label}</legend>
      {loading || error ? <PageState loading={loading} error={error && 'Could not load topics.'} onRetry={reload} /> : (
        <div className="topic-options">
          <button type="button" className="btn-compact" aria-pressed={value === ''} onClick={() => onChange('')}>All</button>
          {topics.map((topic) => (
            <button type="button" className="btn-compact" key={topic.topic} aria-pressed={value === topic.topic}
              disabled={count === 'due' && topic.due === 0 && value !== topic.topic}
              onClick={() => onChange(topic.topic)}>
              {topic.topic} ({count === 'due' && topic.due === 0 ? 'none due' : topic[count]})
            </button>
          ))}
        </div>
      )}
    </fieldset>
  )
}
