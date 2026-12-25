import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { cardImages, removeCardImage, updateCardImage, uploadCardImage } from './api'
import CardImage from './CardImage.jsx'

const acceptedImages = new Set(['image/png', 'image/jpeg', 'image/webp'])
const maxImageBytes = 5 * 1024 * 1024

function clipboardImages(clipboard) {
  if (!clipboard) return []
  const files = Array.from(clipboard.files).filter((file) => file.type.startsWith('image/'))
  if (files.length) return files
  return Array.from(clipboard.items)
    .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
    .map((item) => item.getAsFile())
    .filter(Boolean)
}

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

export default function ImageEditor({ card, onChange, onBusyChange, disabled, pasteTarget, showUpload }) {
  const [placement, setPlacement] = useState('answer')
  const [alt, setAlt] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [announcement, setAnnouncement] = useState('')
  const section = useRef(null)
  const working = useRef(false)
  const images = cardImages(card)

  function setWorking(value) {
    working.current = value
    setBusy(value)
    onBusyChange(value)
  }

  async function addFiles(files) {
    if (working.current || disabled) return
    setWorking(true)
    setError('')
    setAnnouncement('')
    const errors = []
    let added = 0
    try {
      for (const file of files) {
        const name = file.name || 'Pasted image'
        if (file.type && !acceptedImages.has(file.type)) {
          errors.push(name + ': use PNG, JPEG or WebP')
          continue
        }
        if (file.size > maxImageBytes) {
          errors.push(name + ': exceeds 5 MiB')
          continue
        }
        try {
          onChange(await uploadCardImage(card.id, file, placement, alt))
          added++
        } catch (err) {
          errors.push(name + ': ' + err.message)
        }
      }
      if (added) {
        setAlt('')
        setAnnouncement(added === 1 ? 'Image added.' : `${added} images added.`)
      }
      if (errors.length) setError(errors.join(' · '))
    } finally {
      setWorking(false)
    }
  }

  const handlePaste = useEffectEvent((event) => {
    if (event.defaultPrevented) return
    const form = section.current?.closest('form')
    if (!form || form.closest('[inert]') ||
      (event.target !== document.body && !form.contains(event.target))) return
    const files = clipboardImages(event.clipboardData)
    if (!files.length) return
    event.preventDefault()
    if (working.current || disabled) {
      setError('Wait for the current save to finish, then paste again.')
      return
    }
    void addFiles(files)
  })

  useEffect(() => {
    const listener = (event) => handlePaste(event)
    document.addEventListener('paste', listener)
    return () => document.removeEventListener('paste', listener)
  }, [])

  async function change(action) {
    if (working.current || disabled) return
    setWorking(true)
    setError('')
    setAnnouncement('')
    try {
      onChange(await action())
    } catch (err) {
      setError(err.message)
    } finally {
      setWorking(false)
    }
  }

  return (
    <section ref={section} className="editor-section image-editor" aria-labelledby="images-title">
      <h2 id="images-title">Images <span className="image-count">{images.length}</span></h2>
      <p className="editor-hint">Image changes save immediately, independently of the card text.</p>
      {images.length > 0 && <div className="image-grid">
        {images.map((image, index) => <ImageTile key={image.id || image.url} image={image} number={index + 1} busy={busy || disabled}
          onRemove={() => {
            if (confirm('Remove this image?')) change(() => removeCardImage(card.id, image.id))
          }}
          onUpdate={(side, description) => change(() => updateCardImage(card.id, image.id, side, description))} />)}
      </div>}
      <div ref={pasteTarget} tabIndex={0} className="image-paste-target" role="group"
        aria-label="Paste an image" aria-describedby="image-paste-help">
        <strong>Paste an image</strong>
        <small id="image-paste-help">Copy an image or screenshot, then press Ctrl+V or ⌘V in this editor.
          Pasted images use the display and description settings below.</small>
      </div>
      <details className="upload-details" open={showUpload}>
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
      <p role="status" className="editor-hint image-upload-status">
        {busy ? 'Updating images…' : announcement}
      </p>
      {error && <p role="alert" className="editor-error">{error}</p>}
    </section>
  )
}
