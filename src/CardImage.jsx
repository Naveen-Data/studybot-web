import { useEffect, useState } from 'react'
import { getCardImage } from './api'

export default function CardImage({ image }) {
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

  if (!result || result.url !== url || result.version !== version) return null
  if (result.failed) return <div className="notes">Image unavailable.</div>
  return <img className="card-image" src={result.src} alt={alt || 'Card image'} />
}
