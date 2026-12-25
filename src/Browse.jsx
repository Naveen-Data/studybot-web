import { useEffect, useRef, useState } from 'react'
import { deleteCard, editCard, getCards, uploadCardImage, removeCardImage, updateCardImage } from './api'
import CardImage from './CardImage.jsx'
import TopicPicker from './TopicPicker.jsx'

export default function Browse() {
  const [term, setTerm] = useState('')
  const [topic, setTopic] = useState('')
  const [cards, setCards] = useState([])
  const [open, setOpen] = useState(null)
  const [editing, setEditing] = useState(null) // card id being edited, or null
  const [draft, setDraft] = useState({ question: '', answer: '', tags: '', topic: '' })
  const [error, setError] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [placement, setPlacement] = useState('answer')
  const [alt, setAlt] = useState('')
  const [removeImage, setRemoveImage] = useState(false)
  const [saving, setSaving] = useState(false)
  const timer = useRef(null)
  const reqId = useRef(0)

  function search() {
    // saveEdit()/remove() call this directly, bypassing the debounce below, so
    // two fetches can race — apply only the result of whichever was requested
    // last, not whichever happens to resolve last.
    const id = ++reqId.current
    getCards(term, topic)
      .then((data) => { if (id === reqId.current) setCards(data) })
      .catch(() => { if (id === reqId.current) setCards([]) })
  }

  useEffect(() => {
    clearTimeout(timer.current)
    timer.current = setTimeout(search, 200)
    return () => clearTimeout(timer.current)
  }, [term, topic])

  function startEdit(c) {
    setEditing(c.id)
    setError('')
    setImageFile(null)
    setPlacement(c.image?.placement || 'answer')
    setAlt(c.image?.alt || '')
    setRemoveImage(false)
    setDraft({ question: c.question, answer: c.answer, tags: c.tags || '', topic: c.topic || '' })
  }

  async function saveEdit(id) {
    setError('')
    setSaving(true)
    try {
      await editCard(id, draft)
      if (imageFile) await uploadCardImage(id, imageFile, placement, alt)
      else if (removeImage) await removeCardImage(id)
      else {
        const current = cards.find((c) => c.id === id)?.image
        if (current && (current.placement !== placement || current.alt !== alt)) {
          await updateCardImage(id, placement, alt)
        }
      }
      setEditing(null)
      search()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function remove(id) {
    if (!confirm('Delete this card? This cannot be undone.')) return
    await deleteCard(id)
    setOpen(null)
    search()
  }

  return (
    <>
      <input
        placeholder="Search cards…"
        autoComplete="off"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
      />
      <TopicPicker value={topic} onChange={setTopic} />
      {cards.length === 0 ? (
        <div className="empty">No cards.</div>
      ) : (
        cards.map((c) =>
          editing === c.id ? (
            <div key={c.id} className="card">
              <input
                placeholder="Question"
                value={draft.question}
                onChange={(e) => setDraft({ ...draft, question: e.target.value })}
              />
              <textarea
                placeholder="Answer"
                rows={3}
                value={draft.answer}
                onChange={(e) => setDraft({ ...draft, answer: e.target.value })}
              />
              <input
                placeholder="Tags"
                value={draft.tags}
                onChange={(e) => setDraft({ ...draft, tags: e.target.value })}
              />
              <input
                placeholder="Topic (e.g. programming, rag)"
                value={draft.topic}
                onChange={(e) => setDraft({ ...draft, topic: e.target.value })}
              />
              <label className="image-label">
                Image (PNG, JPEG or WebP, up to 5 MiB)
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => {
                  const file = e.target.files?.[0] || null
                  if (file && file.size > 5 * 1024 * 1024) {
                    setError('Image exceeds 5 MiB')
                    e.target.value = ''
                    setImageFile(null)
                  } else {
                    setError('')
                    setImageFile(file)
                    if (file) setRemoveImage(false)
                  }
                }} />
              </label>
              {c.image && !removeImage && <CardImage image={c.image} />}
              <select value={placement} onChange={(e) => setPlacement(e.target.value)}>
                <option value="answer">Show with answer</option>
                <option value="question">Show with question</option>
              </select>
              <input placeholder="Image description" maxLength={200} value={alt}
                onChange={(e) => setAlt(e.target.value)} />
              {c.image && <button onClick={() => { setRemoveImage(!removeImage); setImageFile(null) }}>
                {removeImage ? 'Keep existing image' : 'Remove image on save'}
              </button>}
              {error && <div className="notes" style={{ color: '#e05555' }}>{error}</div>}
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="wide" disabled={saving} onClick={() => saveEdit(c.id)}>Save</button>
                <button onClick={() => setEditing(null)} style={{ flex: '0 0 auto', padding: '14px 20px' }}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div key={c.id} className="row" onClick={() => setOpen(open === c.id ? null : c.id)}>
              <div className="qq">{c.front}</div>
              {open === c.id && (
                <>
                  {c.image && <CardImage image={c.image} />}
                  <div className="aa">
                    {c.back}
                    {c.topic && (
                      <>
                        <br />
                        📂 {c.topic}
                      </>
                    )}
                    {c.tags && (
                      <>
                        <br />
                        🏷 {c.tags}
                      </>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 10 }} onClick={(e) => e.stopPropagation()}>
                    <button
                      style={{ fontSize: 12, padding: '6px 10px', minHeight: 'auto' }}
                      onClick={() => startEdit(c)}
                    >
                      Edit
                    </button>
                    <button
                      style={{ fontSize: 12, padding: '6px 10px', minHeight: 'auto' }}
                      onClick={() => remove(c.id)}
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          )
        )
      )}
    </>
  )
}
