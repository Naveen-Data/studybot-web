import { useEffect, useState } from 'react'
import { getCardImage } from './api'

export default function CardImage({ image, preview = false }) {
  const { url, version, alt } = image
  const [result, setResult] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    let objectUrl = ''
    getCardImage({ url }, controller.signal).then((blob) => {
      if (controller.signal.aborted) return
      objectUrl = URL.createObjectURL(blob)
      setResult({ url, version, src: objectUrl })
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ url, version, failed: true })
    })
    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [url, version])

  const current = result && result.url === url && result.version === version ? result : null
  if (!current && !preview) return null

  return (
    <div className={preview ? 'card-image-frame image-preview' : 'card-image-frame'}>
      {current?.failed ? <span className="supporting-text">Image unavailable.</span> :
        current && <img className="card-image" src={current.src} alt={alt || 'Card image'} />}
    </div>
  )
}
