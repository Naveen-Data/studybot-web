import { useCallback, useState } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { addNote, deleteNote, editNote, getNotes } from './api'
import PageState from './PageState.jsx'
import useResource from './useResource.js'

const blankNote = { topic: '', content: '', tags: '' }
const markdownHeadings = { h1: 'h3', h2: 'h4', h3: 'h5', h4: 'h6', h5: 'h6' }

function NoteForm({ id, initial, onSave, onCancel }) {
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function field(name) {
    return { value: draft[name], onChange: (event) => setDraft({ ...draft, [name]: event.target.value }) }
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await onSave(draft)
      if (!onCancel) setDraft(blankNote)
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card form-stack" onSubmit={submit} aria-describedby={error ? `${id}-error` : undefined}>
      <h2>{onCancel ? 'Edit note' : 'New note'}</h2>
      <label className="field">Topic<input required {...field('topic')} /></label>
      <label className="field">Content<textarea rows={4} required {...field('content')} /></label>
      <label className="field">Tags (optional)
        <input aria-describedby={`${id}-tags-help`} {...field('tags')} />
        <small id={`${id}-tags-help`}>Separate tags with commas.</small>
      </label>
      {error && <p id={`${id}-error`} className="editor-error" role="alert">{error}</p>}
      <div className="action-row">
        {onCancel && <button type="button" className="btn-secondary" disabled={busy} onClick={onCancel}>Cancel</button>}
        <button type="submit" className="btn-primary" disabled={busy || !draft.topic.trim() || !draft.content.trim()}>
          {busy ? 'Saving…' : 'Save note'}
        </button>
      </div>
    </form>
  )
}

export default function Notes() {
  const [term, setTerm] = useState('')
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const load = useCallback(() => getNotes(term), [term])
  const { data: notes, error, loading, reload } = useResource(load, 200)

  async function remove(id) {
    if (!confirm('Delete this note? This cannot be undone.')) return
    setDeleting(id)
    setDeleteError('')
    try {
      await deleteNote(id)
      reload()
    } catch (error) {
      setDeleteError(error.message)
    } finally {
      setDeleting(null)
    }
  }

  return (
    <>
      <NoteForm id="new-note" initial={blankNote} onSave={async ({ topic, content, tags }) => {
        await addNote(topic.trim(), content.trim(), tags.trim() || undefined)
        reload()
      }} />
      <label className="field browse-search">Search notes
        <input type="search" autoComplete="off" value={term} onChange={(event) => setTerm(event.target.value)} />
      </label>
      <PageState loading={loading} error={error && 'Could not load notes.'} onRetry={reload}
        empty={notes?.length === 0 ? (term ? 'No matching notes.' : 'No session notes yet.') : null} />
      {deleteError && <p className="editor-error" role="alert">{deleteError}</p>}
      {notes?.map((note) => editing === note.id ? (
        <NoteForm key={note.id} id={`note-${note.id}`}
          initial={{ topic: note.topic, content: note.content, tags: note.tags || '' }}
          onCancel={() => setEditing(null)} onSave={async (draft) => {
            await editNote(note.id, draft)
            setEditing(null)
            reload()
          }} />
      ) : (
        <article className="card" key={note.id}>
          <div className="note-header">
            <div>
              <h2>{note.topic}</h2>
              {note.tags && <div className="tags">Tags · {note.tags}</div>}
            </div>
            <div className="action-row">
              <button type="button" className="btn-compact" onClick={() => setEditing(note.id)}>Edit</button>
              <button type="button" className="btn-compact btn-danger" disabled={deleting !== null} onClick={() => remove(note.id)}>
                {deleting === note.id ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
          <details className="note-details">
            <summary>Read note<span className="sr-only"> about {note.topic}</span></summary>
            <div className="markdown">
              <Markdown skipHtml remarkPlugins={[remarkGfm]} components={markdownHeadings}>{note.content}</Markdown>
            </div>
          </details>
        </article>
      ))}
    </>
  )
}
