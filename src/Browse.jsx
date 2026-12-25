import { useEffect, useRef, useState } from 'react'
import { deleteCard, editCard, getCards, cardImages } from './api'
import CardEditor from './CardEditor.jsx'
import CardImage from './CardImage.jsx'
import TopicPicker from './TopicPicker.jsx'
import PageState from './PageState.jsx'

export default function Browse() {
  const [term, setTerm] = useState('')
  const [topic, setTopic] = useState('')
  const [cards, setCards] = useState([])
  const [open, setOpen] = useState(null)
  const [editing, setEditing] = useState(null)
  const [draft, setDraft] = useState({})
  const [error, setError] = useState('')
  const [listError, setListError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [mediaBusy, setMediaBusy] = useState(false)
  const [revision, setRevision] = useState(0)
  const restoreFocus = useRef(false)
  const focusTarget = useRef(null)

  useEffect(() => {
    let current = true
    const timer = setTimeout(() => {
      getCards(term, topic).then(
        (data) => { if (current) { setCards(data); setListError(''); setLoading(false) } },
        (error) => { if (current) { setListError(error.message); setLoading(false) } },
      )
    }, 200)
    return () => { current = false; clearTimeout(timer) }
  }, [term, topic, revision])

  useEffect(() => {
    if (!editing && !loading && restoreFocus.current) {
      focusTarget.current?.focus()
      restoreFocus.current = false
    }
  }, [editing, loading])

  function reload() {
    setLoading(true)
    setRevision((current) => current + 1)
  }

  function startEdit(card) {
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
      await editCard(editing.id, draft)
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
    <CardEditor card={editing} draft={draft} onDraftChange={setDraft} onSave={save}
      onCancel={closeEditor} saving={busy} mediaBusy={mediaBusy} onMediaBusyChange={setMediaBusy}
      error={error} onImagesChange={(updated) => {
        setEditing(updated)
        setCards((list) => list.map((card) => card.id === updated.id ? updated : card))
      }} />
  )

  return (
    <>
      <label className="field browse-search">Search cards
        <input type="search" autoComplete="off" value={term}
          onChange={(event) => { setLoading(true); setTerm(event.target.value) }} />
      </label>
      <TopicPicker value={topic} onChange={(value) => {
        if (value !== topic) { setLoading(true); setTopic(value) }
      }} />
      <PageState loading={loading} error={!loading && listError} onRetry={reload}
        empty={!loading && cards.length === 0 ? 'No cards found.' : null} />
      {!loading && cards.map((card) => {
        const expanded = open === card.id
        const images = cardImages(card)
        return (
          <article className="row disclosure-row" key={card.id}>
            <button type="button" className="disclosure" ref={expanded ? focusTarget : undefined}
              aria-expanded={expanded} aria-controls={`card-panel-${card.id}`}
              onClick={() => setOpen(expanded ? null : card.id)}>
              {card.front}<span aria-hidden="true">{expanded ? '−' : '+'}</span>
            </button>
            <div id={`card-panel-${card.id}`} hidden={!expanded} className="disclosure-content">
              {expanded && <>
                {images.filter((image) => image.placement === 'question').map((image) => <CardImage key={image.id || image.url} image={image} />)}
                <div className="a">{card.back}</div>
                {images.filter((image) => image.placement === 'answer').map((image) => <CardImage key={image.id || image.url} image={image} />)}
                {card.topic && <div className="tags">Topic · {card.topic}</div>}
                {card.tags && <div className="tags">Tags · {card.tags}</div>}
                <div className="action-row">
                  <button type="button" className="btn-compact" disabled={busy} onClick={() => startEdit(card)}>Edit</button>
                  <button type="button" className="btn-compact btn-danger" disabled={busy} onClick={() => remove(card.id)}>Delete</button>
                </div>
              </>}
            </div>
          </article>
        )
      })}
    </>
  )
}
