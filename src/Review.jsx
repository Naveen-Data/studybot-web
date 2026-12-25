import { useCallback, useEffect, useRef, useState } from 'react'
import { getDue, answer, cardImages } from './api'
import TopicPicker from './TopicPicker.jsx'
import CardImage from './CardImage.jsx'
import PageState from './PageState.jsx'
import useResource from './useResource.js'

const ratings = [[1, 'Again'], [3, 'Hard'], [4, 'Good'], [5, 'Easy']]

export default function Review({ setCount }) {
  const [topic, setTopic] = useState('')
  const load = useCallback(() => getDue(topic), [topic])
  const { data, error, loading, reload } = useResource(load)
  useEffect(() => {
    if (!data) setCount('')
  }, [data, setCount])

  return (
    <>
      <TopicPicker value={topic} onChange={setTopic} count="due" />
      {data ? <ReviewQueue key={topic} initial={data} setCount={setCount} topic={topic} /> :
        <PageState loading={loading} error={error && 'Could not load due cards.'} onRetry={reload} />}
    </>
  )
}

function ReviewQueue({ initial, setCount, topic }) {
  const [queue, setQueue] = useState(initial)
  const [index, setIndex] = useState(0)
  const [shown, setShown] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState(null)
  const [interval, setInterval] = useState(null)
  const submitting = useRef(false)
  const card = queue[index]

  useEffect(() => {
    setCount(card ? `${index + 1}/${queue.length}${interval ? ` · +${interval}d` : ''}` : '')
    return () => setCount('')
  }, [card, index, interval, queue.length, setCount])

  const rate = useCallback(async (quality) => {
    if (!card || submitting.current) return
    submitting.current = true
    setBusy(true)
    setFailure(null)
    try {
      const result = await answer(card.id, quality)
      setInterval(result.interval_days ?? null)
      if (quality === 1) setQueue((current) => [...current, card])
      setIndex((current) => current + 1)
      setShown(false)
    } catch (error) {
      setFailure({ message: error.message, quality })
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }, [card])

  useEffect(() => {
    function onKey(event) {
      if (!card || event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey ||
        event.metaKey || event.shiftKey || submitting.current ||
        event.target.closest?.('button, input, textarea, select, a, summary, [contenteditable], [role="button"], [role="tab"]')) return
      if (event.key === ' ' && !shown) {
        event.preventDefault()
        setShown(true)
      } else if (shown && /^[1-4]$/.test(event.key)) {
        rate(ratings[Number(event.key) - 1][0])
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [card, shown, rate])

  if (!card) return <PageState empty={topic ? `Nothing due in ${topic}.` : 'Nothing due.'} />
  const images = cardImages(card)

  return (
    <>
      <article className="card">
        <div className="q">{card.front}</div>
        {images.filter((image) => image.placement === 'question').map((image) => <CardImage key={image.id || image.url} image={image} />)}
        {shown && <div className="a">{card.back}</div>}
        {shown && images.filter((image) => image.placement === 'answer').map((image) => <CardImage key={image.id || image.url} image={image} />)}
        {shown && card.notes && <div className="notes">{card.notes}</div>}
        {card.tags && <div className="tags">{card.tags}</div>}
      </article>
      {shown ? (
        <>
          <div className="rate" aria-label="Rate this card">
            {ratings.map(([quality, label]) => <button key={quality} type="button" className="btn-secondary"
              disabled={busy} onClick={() => rate(quality)}>{label}</button>)}
          </div>
          <div className="kbd">Press 1–4 to rate</div>
          {busy && <p role="status">Saving rating…</p>}
          {failure && <PageState error={`Could not save rating. ${failure.message}`} onRetry={() => rate(failure.quality)} />}
        </>
      ) : (
        <>
          <button type="button" className="wide" onClick={() => setShown(true)}>Reveal</button>
          <div className="kbd">Press Space to reveal</div>
        </>
      )}
    </>
  )
}
