import { useState } from 'react'
import { cardImages, removeCardImage, updateCardImage, uploadCardImage } from './api'
import CardImage from './CardImage.jsx'

function PlacementSelect({ value, onChange, disabled }) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled}>
      <option value="answer">With answer</option>
      <option value="question">With question</option>
    </select>
  )
}

function ImageTile({ image, number, busy, onRemove, onUpdate }) {
  const [placement, setPlacement] = useState(image.placement)
  const [alt, setAlt] = useState(image.alt || '')
  const changed = placement !== image.placement || alt !== (image.alt || '')
  return (
    <div className="image-tile" role="group" aria-label={`Image ${number}`}>
      <div className="image-preview"><CardImage image={image} /></div>
      <div className="image-details">
        <label className="editor-field">Display
          <PlacementSelect value={placement} onChange={setPlacement} disabled={busy} />
        </label>
        <label className="editor-field">Description
          <input value={alt} maxLength={200} disabled={busy}
            placeholder="Describe the image" onChange={(event) => setAlt(event.target.value)} />
        </label>
        <div className="image-actions">
          {changed && <button type="button" className="btn-compact" disabled={busy}
            onClick={() => onUpdate(placement, alt)}>Save details</button>}
          <button type="button" className="btn-compact btn-danger" aria-label={`Remove image ${number}`} disabled={busy} onClick={onRemove}>Remove</button>
        </div>
      </div>
    </div>
  )
}

export default function ImageEditor({ card, onChange, onBusyChange, disabled }) {
  const [placement, setPlacement] = useState('answer')
  const [alt, setAlt] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const images = cardImages(card)

  function setWorking(value) {
    setBusy(value)
    onBusyChange(value)
  }

  async function addFiles(files) {
    setWorking(true)
    setError('')
    const errors = []
    let added = 0
    try {
      for (const file of files) {
        if (file.size > 5 * 1024 * 1024) {
          errors.push(file.name + ': exceeds 5 MiB')
          continue
        }
        try {
          onChange(await uploadCardImage(card.id, file, placement, alt))
          added++
        } catch (err) {
          errors.push(file.name + ': ' + err.message)
        }
      }
      if (added) setAlt('')
      if (errors.length) setError(errors.join(' · '))
    } finally {
      setWorking(false)
    }
  }

  async function change(action) {
    setWorking(true)
    setError('')
    try {
      onChange(await action())
    } catch (err) {
      setError(err.message)
    } finally {
      setWorking(false)
    }
  }

  return (
    <section className="editor-section image-editor" aria-labelledby="images-title">
      <h2 id="images-title">Images <span className="image-count">{images.length}</span></h2>
      <p className="editor-hint">Image changes save immediately, independently of the card text.</p>
      {images.length > 0 && <div className="image-grid">
        {images.map((image, index) => <ImageTile key={image.id || image.url} image={image} number={index + 1} busy={busy || disabled}
          onRemove={() => {
            if (confirm('Remove this image?')) change(() => removeCardImage(card.id, image.id))
          }}
          onUpdate={(side, description) => change(() => updateCardImage(card.id, image.id, side, description))} />)}
      </div>}
      <details className="upload-details">
        <summary>+ Add images</summary>
        <div className="upload-fields">
          <label className="editor-field">Display
            <PlacementSelect value={placement} onChange={setPlacement} disabled={busy || disabled} />
          </label>
          <label className="editor-field">Description (optional)
            <input value={alt} maxLength={200} disabled={busy || disabled}
              placeholder="Describe the image" onChange={(event) => setAlt(event.target.value)} />
          </label>
          <label className="editor-field">Choose files
            <input type="file" multiple accept="image/png,image/jpeg,image/webp" aria-describedby="upload-help" disabled={busy || disabled}
              onChange={(event) => {
                const files = Array.from(event.target.files || [])
                event.target.value = ''
                if (files.length) addFiles(files)
              }} />
            <small id="upload-help">PNG, JPEG or WebP, up to 5 MiB each.</small>
          </label>
        </div>
      </details>
      {busy && <p role="status" className="editor-hint">Updating images…</p>}
      {error && <p role="alert" className="editor-error">{error}</p>}
    </section>
  )
}
