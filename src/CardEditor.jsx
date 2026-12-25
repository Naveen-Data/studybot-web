import { useEffect, useRef } from 'react'
import RichCardField from './RichCardField.jsx'
import useCardImages from './useCardImages.js'

export default function CardEditor({ card, draft, onDraftChange, onSave, onCancel, onImagesChange,
  saving, mediaBusy, onMediaBusyChange, error, focusImages }) {
  const heading = useRef(null)
  const media = useCardImages({ card, onImagesChange, onBusyChange: onMediaBusyChange, saving })
  useEffect(() => {
    if (!focusImages) heading.current?.focus()
  }, [focusImages])

  function field(name) {
    return {
      value: draft[name],
      onChange: (event) => onDraftChange((current) => ({ ...current, [name]: event.target.value })),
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
        <p className="editor-hint">Paste an image or choose Add image in either box. Image uploads and removals save immediately.</p>
        <RichCardField title="Question" side="question" value={draft.question} media={media}
          disabled={saving || mediaBusy} onChange={(question) => onDraftChange((current) => ({ ...current, question }))} />
        <RichCardField title="Answer" side="answer" value={draft.answer} media={media} autoFocus={focusImages}
          disabled={saving || mediaBusy} onChange={(answer) => onDraftChange((current) => ({ ...current, answer }))} />
        <p className="editor-hint image-upload-status" role="status">{media.status}</p>
        {media.error && <p role="alert" className="editor-error">{media.error}</p>}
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
