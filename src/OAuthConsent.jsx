import { useEffect, useState } from 'react'
import { decideOAuthRequest, getOAuthRequest } from './api'

export default function OAuthConsent() {
  const requestId = new URLSearchParams(window.location.search).get('request_id') || ''
  const [request, setRequest] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [lifetime, setLifetime] = useState(7)

  useEffect(() => {
    getOAuthRequest(requestId).then(setRequest).catch((err) => setError(err.message))
  }, [requestId])

  async function decide(approved) {
    setBusy(true)
    setError('')
    try {
      const result = await decideOAuthRequest(requestId, approved, lifetime)
      window.location.assign(result.redirect_url)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  if (error) return <main><div className="card"><div className="q">Request unavailable</div><div className="notes">{error}</div></div></main>
  if (!request) return <main><div className="empty">Loading authorization request…</div></main>

  return (
    <main style={{ paddingTop: 48 }}>
      <div className="card">
        <div className="q">Allow an OAuth app to access Study Buddy?</div>
        <div className="notes"><strong>Unverified app name:</strong> {request.client_name}</div>
        <div className="notes"><strong>Callback domain:</strong> {request.redirect_host}</div>
        <div className="notes">Only approve if you trust the app and its callback domain.</div>
        <div className="notes">Choose how long each access token lasts. You can disconnect this app later from MCP Access.</div>
        <div className="tabs" style={{ margin: '12px 0' }}>
          {[7, 30, 90].map((days) => <button key={days} className={lifetime === days ? 'on' : ''} onClick={() => setLifetime(days)}>{days} days</button>)}
        </div>
        <ul>{request.scope.map((scope) => <li key={scope}>{scope}</li>)}</ul>
        {error && <div className="notes" style={{ color: '#e05555' }}>{error}</div>}
        <button className="wide" disabled={busy} onClick={() => decide(true)}>Approve access</button>
        <button style={{ width: '100%', marginTop: 8 }} disabled={busy} onClick={() => decide(false)}>Deny</button>
      </div>
    </main>
  )
}
