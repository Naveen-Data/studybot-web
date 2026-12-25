import { useState } from 'react'
import { cardImages, removeCardImage, updateCardImage, uploadCardImage } from './api'
import CardImage from './CardImage.jsx'

function ImageTile({ image, busy, onRemove, onUpdate }) {
  const [placement, setPlacement] = useState(image.placement)
  const [alt, setAlt] = useState(image.alt || '')
  return (
    <div className="image-tile">
      <div className="image-preview">
        <CardImage image={image} />
        <button type="button" className="image-remove" aria-label="Remove image" title="Remove image"
          disabled={busy} onClick={onRemove}>×</button>
      </div>
      <select aria-label="Image placement" value={placement} onChange={(e) => setPlacement(e.target.value)}>
        <option value="answer">Show with answer</option>
        <option value="question">Show with question</option>
      </select>
      <input aria-label="Image description" placeholder="Image description" maxLength={200}
        value={alt} onChange={(e) => setAlt(e.target.value)} />
      {(placement !== image.placement || alt !== (image.alt || '')) &&
        <button type="button" disabled={busy} onClick={() => onUpdate(placement, alt)}>Save image details</button>}
    </div>
  )
}

export default function ImageEditor({ card, onChange }) {
  const [placement, setPlacement] = useState('answer')
  const [alt, setAlt] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const images = cardImages(card)

  async function addFiles(files) {
    setBusy(true)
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
          const updated = await uploadCardImage(card.id, file, placement, alt)
          onChange(updated)
          added++
        } catch (err) {
          errors.push(file.name + ': ' + err.message)
        }
      }
      if (added) setAlt('')
      if (errors.length) setError(errors.join(' · '))
    } finally {
      setBusy(false)
    }
  }

  async function change(action) {
    setBusy(true)
    setError('')
    try {
      onChange(await action())
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="image-editor" aria-label="Card images">
      <h3>Images</h3>
      <div className="image-grid">
        {images.map((image) => <ImageTile key={image.id} image={image} busy={busy}
          onRemove={() => change(() => removeCardImage(card.id, image.id))}
          onUpdate={(side, description) => change(() => updateCardImage(card.id, image.id, side, description))} />)}
      </div>
      <label className="image-label">Placement for new images
        <select value={placement} onChange={(e) => setPlacement(e.target.value)}>
          <option value="answer">Show with answer</option>
          <option value="question">Show with question</option>
        </select>
      </label>
      <input placeholder="Description for new images (optional)" maxLength={200}
        value={alt} onChange={(e) => setAlt(e.target.value)} />
      <label className="image-label">Add images (PNG, JPEG or WebP, up to 5 MiB each)
        <input type="file" multiple accept="image/png,image/jpeg,image/webp" disabled={busy}
          onChange={(e) => {
            const files = Array.from(e.target.files || [])
            e.target.value = ''
            if (files.length) addFiles(files)
          }} />
      </label>
      <div className="notes">{busy ? 'Updating images…' : 'Image changes save immediately.'}</div>
      {error && <div role="alert" className="notes" style={{ color: '#e05555' }}>{error}</div>}
    </section>
  )
}
