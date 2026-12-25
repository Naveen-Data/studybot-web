import { useCallback, useEffect, useState } from 'react'

export default function useResource(load, delay = 0) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState(null)
  const reload = useCallback(() => setVersion((current) => current + 1), [])

  useEffect(() => {
    let current = true
    const timer = setTimeout(() => load().then(
      (data) => { if (current) setResult({ load, version, data }) },
      (error) => { if (current) setResult({ load, version, error: error.message }) },
    ), delay)
    return () => { current = false; clearTimeout(timer) }
  }, [load, version, delay])

  const active = result?.load === load && result.version === version ? result : null
  return { data: active?.data, error: active?.error, loading: !active, reload }
}
