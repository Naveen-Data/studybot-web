import { useEffect, useRef } from 'react'
import ImageEditor from './ImageEditor.jsx'

export default function CardEditor({ card, draft, onDraftChange, onSave, onCancel, onImagesChange,
  saving, mediaBusy, onMediaBusyChange, error, focusImages }) {
  const heading = useRef(null)
  const pasteTarget = useRef(null)
  useEffect(() => {
    const target = focusImages ? pasteTarget.current : heading.current
    target?.focus()
  }, [focusImages])

  function field(name) {
    return {
      value: draft[name],
      onChange: (event) => onDraftChange({ ...draft, [name]: event.target.value }),
    }
  }

  return (
    <form className="card-editor" aria-describedby={error ? "card-edit-error" : undefined} onSubmit={(event) => { event.preventDefault(); onSave() }}>
      <div className="editor-heading">
        <button type="button" className="editor-back" onClick={onCancel} disabled={saving || mediaBusy}>
          ← Back to Browse
        </button>
        <h1 ref={heading} tabIndex={-1}>Edit card</h1>
      </div>

      <section className="editor-section" aria-labelledby="content-title">
        <h2 id="content-title">Card content</h2>
        <label className="editor-field">Question
          <textarea rows={3} {...field('question')} />
        </label>
        <label className="editor-field">Answer
          <textarea rows={5} {...field('answer')} />
        </label>
      </section>

      <section className="editor-section" aria-labelledby="details-title">
        <h2 id="details-title">Organization</h2>
        <div className="editor-fields">
          <label className="editor-field">Topic
            <input placeholder="e.g. programming" {...field('topic')} />
          </label>
          <label className="editor-field">Tags
            <input aria-describedby="card-tag-help" placeholder="e.g. python, typing" {...field('tags')} />
            <small id="card-tag-help">Separate tags with commas.</small>
          </label>
        </div>
      </section>

      <ImageEditor card={card} onChange={onImagesChange} onBusyChange={onMediaBusyChange} disabled={saving} pasteTarget={pasteTarget} showUpload={focusImages} />

      {error && <p id="card-edit-error" role="alert" className="editor-error">{error}</p>}
      <div className="editor-actions">
        <button type="button" onClick={onCancel} disabled={saving || mediaBusy}>Cancel</button>
        <button type="submit" className="wide" disabled={saving || mediaBusy}>
          {saving ? 'Saving…' : 'Save card'}
        </button>
      </div>
    </form>
  )
}
