import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { deleteCard, editCard, getCards, cardImages } from './api'
import CardText from './CardText.jsx'
import { cardPreview, keepAttachedImages, markdownMarker } from './cardMarkup.js'
import TopicPicker from './TopicPicker.jsx'
import PageState from './PageState.jsx'

const CardEditor = lazy(() => import('./CardEditor.jsx'))
const PAGE_SIZE = 50

export default function Browse() {
  const [term, setTerm] = useState('')
  const [topic, setTopic] = useState('')
  const [cards, setCards] = useState([])
  const [offset, setOffset] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [legacyLimit, setLegacyLimit] = useState(false)
  const [open, setOpen] = useState(null)
  const [editing, setEditing] = useState(null)
  const [focusImages, setFocusImages] = useState(false)
  const [draft, setDraft] = useState({})
  const [error, setError] = useState('')
  const [listError, setListError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [mediaBusy, setMediaBusy] = useState(false)
  const [revision, setRevision] = useState(0)
  const restoreFocus = useRef(false)
  const focusTarget = useRef(null)
  const resultsHeading = useRef(null)
  const focusResults = useRef(false)

  useEffect(() => {
    let current = true
    const timer = setTimeout(() => {
      getCards(term, topic, PAGE_SIZE, offset).then(
        (data) => {
          if (!current) return
          const legacy = Array.isArray(data)
          const pageCards = legacy ? data : data.cards
          if (offset > 0 && (legacy || !pageCards.length)) {
            setOffset(legacy ? 0 : Math.max(0, offset - PAGE_SIZE))
            return
          }
          setCards(pageCards)
          setHasMore(!legacy && data.has_more)
          setLegacyLimit(legacy && data.length === 200)
          setListError('')
          setLoading(false)
        },
        (error) => {
          if (!current) return
          setCards([])
          setHasMore(false)
          setLegacyLimit(false)
          setListError(error.message)
          setLoading(false)
        },
      )
    }, 200)
    return () => { current = false; clearTimeout(timer) }
  }, [term, topic, offset, revision])

  useEffect(() => {
    if (!editing && !loading && restoreFocus.current) {
      const target = focusTarget.current ?? resultsHeading.current
      target?.focus()
      restoreFocus.current = false
    }
    if (!loading && focusResults.current) {
      resultsHeading.current?.focus()
      focusResults.current = false
    }
  }, [editing, loading])

  function changePage(next) {
    focusResults.current = true
    setOpen(null)
    setLoading(true)
    setOffset(next)
  }

  function reload() {
    setLoading(true)
    setRevision((current) => current + 1)
  }

  function startEdit(card, images = false) {
    setFocusImages(images)
    setEditing(card)
    setError('')
    setDraft({ question: card.question, answer: card.answer ?? '', tags: card.tags || '', topic: card.topic || '' })
  }

  function closeEditor() {
    restoreFocus.current = true
    setEditing(null)
  }

  async function save() {
    setError('')
    setBusy(true)
    try {
      const images = cardImages(editing)
      await editCard(editing.id, {
        ...draft,
        question: keepAttachedImages(draft.question, images, 'question'),
        answer: keepAttachedImages(draft.answer, images, 'answer'),
      })
      reload()
      closeEditor()
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function remove(id) {
    if (!confirm('Delete this card? This cannot be undone.')) return
    setBusy(true)
    setListError('')
    try {
      await deleteCard(id)
      setOpen(null)
      reload()
    } catch (error) {
      setListError(error.message)
    } finally {
      setBusy(false)
    }
  }

  if (editing) return (
    <Suspense fallback={<PageState loading />}>
      <CardEditor card={editing} draft={draft} onDraftChange={setDraft} onSave={save}
        onCancel={closeEditor} saving={busy} mediaBusy={mediaBusy} onMediaBusyChange={setMediaBusy}
        error={error} focusImages={focusImages} onImagesChange={(updated) => {
          setEditing(updated)
          setCards((list) => list.map((card) => card.id === updated.id ? updated : card))
        }} />
    </Suspense>
  )

  return (
    <>
      <label className="field browse-search">Search cards
        <input type="search" autoComplete="off" value={term}
          onChange={(event) => {
            setLoading(true)
            setOpen(null)
            setOffset(0)
            setTerm(event.target.value)
          }} />
      </label>
      <TopicPicker value={topic} onChange={(value) => {
        if (value === topic) return
        setLoading(true)
        setOpen(null)
        setOffset(0)
        setTopic(value)
      }} />
      <p className="browse-results supporting-text" role="status" ref={resultsHeading} tabIndex={-1}>
        {!loading && cards.length > 0 && `Showing cards ${offset + 1}–${offset + cards.length}`}
        {!loading && legacyLimit && ' · The server currently returns up to 200 cards. Search or filter by topic to narrow results.'}
      </p>
      <PageState loading={loading} error={!loading && listError} onRetry={reload}
        empty={!loading && !listError && cards.length === 0 ? 'No cards found.' : null} />
      {!loading && cards.map((card) => {
        const expanded = open === card.id
        const images = cardImages(card)
        return (
          <article className="row disclosure-row" key={card.id}>
            <button type="button" className="disclosure" ref={expanded ? focusTarget : undefined}
              aria-expanded={expanded} aria-controls={`card-panel-${card.id}`}
              onClick={() => setOpen(expanded ? null : card.id)}>
              {cardPreview(card.front) || 'Image card'}<span aria-hidden="true">{expanded ? '−' : '+'}</span>
            </button>
            <div id={`card-panel-${card.id}`} hidden={!expanded} className="disclosure-content">
              {expanded && <>
                <CardText text={card.front?.startsWith(markdownMarker) ? card.front : ''} className="browse-question"
                  images={images.filter((image) => image.placement === 'question')} />
                <CardText text={card.back} className="a" images={images.filter((image) => image.placement === 'answer')} />
                {card.topic && <div className="tags">Topic · {card.topic}</div>}
                {card.tags && <div className="tags">Tags · {card.tags}</div>}
                <div className="action-row">
                  <button type="button" className="btn-compact" disabled={busy} onClick={() => startEdit(card)}>Edit</button>
                  <button type="button" className="btn-compact" disabled={busy} onClick={() => startEdit(card, true)}>Add images</button>
                  <button type="button" className="btn-compact btn-danger" disabled={busy} onClick={() => remove(card.id)}>Delete</button>
                </div>
              </>}
            </div>
          </article>
        )
      })}
      {!loading && !listError && (offset > 0 || hasMore) &&
        <div role="group" aria-label="Card results pages" className="browse-pagination">
          <button type="button" className="btn-secondary" disabled={offset === 0}
            onClick={() => changePage(offset - PAGE_SIZE)}>Previous</button>
          <span>Page {offset / PAGE_SIZE + 1}</span>
          <button type="button" className="btn-secondary" disabled={!hasMore}
            onClick={() => changePage(offset + PAGE_SIZE)}>Next</button>
        </div>}
    </>
  )
}
