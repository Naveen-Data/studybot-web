import { useRef, useState } from 'react'
import { cardImages, removeCardImage, updateCardImage, uploadCardImage } from './api'

const acceptedImages = new Set(['image/png', 'image/jpeg', 'image/webp'])
const maxImageBytes = 5 * 1024 * 1024

export function clipboardImages(clipboard) {
  if (!clipboard) return []
  const files = Array.from(clipboard.files).filter((file) => file.type.startsWith('image/'))
  if (files.length) return files
  return Array.from(clipboard.items)
    .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
    .map((item) => item.getAsFile())
    .filter(Boolean)
}

export default function useCardImages({ card, onImagesChange, onBusyChange, saving }) {
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const working = useRef(false)

  async function perform(action) {
    if (working.current || saving) return
    working.current = true
    onBusyChange(true)
    setError('')
    setStatus('Updating images…')
    try {
      await action()
    } catch (error) {
      setError(error.message)
      setStatus('')
    } finally {
      working.current = false
      onBusyChange(false)
    }
  }

  function add(files, side, onAdded) {
    return perform(async () => {
      const errors = []
      const attached = []
      let previous = new Set(cardImages(card).map(({ id }) => id))
      for (const file of files) {
        if (file.type && !acceptedImages.has(file.type)) {
          errors.push(`${file.name}: use PNG, JPEG or WebP`)
          continue
        }
        if (file.size > maxImageBytes) {
          errors.push(`${file.name}: exceeds 5 MiB`)
          continue
        }
        try {
          const updated = await uploadCardImage(card.id, file, side, '')
          const images = cardImages(updated)
          const added = updated.uploaded_image_id == null
            ? images.filter(({ id }) => !previous.has(id)).at(-1)
            : images.find(({ id }) => id === updated.uploaded_image_id)
          if (added) attached.push(added)
          previous = new Set(images.map(({ id }) => id))
          onImagesChange(updated)
        } catch (error) {
          errors.push(`${file.name}: ${error.message}`)
        }
      }
      if (attached.length) onAdded(attached)
      setError(errors.join(' · '))
      setStatus(attached.length === 1 ? 'Image added.' : attached.length ? `${attached.length} images added.` : '')
    })
  }

  function remove(image) {
    return perform(async () => {
      onImagesChange(await removeCardImage(card.id, image.id))
      setStatus('Image removed.')
    })
  }

  function update(image, side, description) {
    return perform(async () => {
      onImagesChange(await updateCardImage(card.id, image.id, side, description))
      setStatus('Image details saved.')
    })
  }

  return { images: cardImages(card), error, status, add, remove, update }
}
