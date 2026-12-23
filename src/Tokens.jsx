import { useEffect, useState } from 'react'
import { createToken, getOAuthClients, getTokens, revokeOAuthClient, revokeToken } from './api'

export default function Tokens() {
  const [tokens, setTokens] = useState(null)
  const [created, setCreated] = useState(null)
  const [error, setError] = useState('')
  const [view, setView] = useState('tokens')
  const [clients, setClients] = useState(null)

  function load() {
    getTokens().then(setTokens).catch(() => setTokens([]))
  }

  useEffect(load, [])
  useEffect(() => { getOAuthClients().then(setClients).catch(() => setClients([])) }, [])

  async function handleCreate() {
    const name = prompt('Token name (e.g. "Claude Desktop"):')
    if (!name) return
    setError('')
    try {
      const t = await createToken(name)
      setCreated(t.token)
      load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleRevoke(id) {
    await revokeToken(id)
    load()
  }

  async function handleDisconnect(clientId) {
    await revokeOAuthClient(clientId)
    getOAuthClients().then(setClients)
  }

  if (tokens === null || clients === null) return <div className="empty">Loading…</div>

  return (
    <>
      <div className="tabs" style={{ marginBottom: 14 }}>
        <button className={view === 'tokens' ? 'on' : ''} onClick={() => setView('tokens')}>Personal tokens</button>
        <button className={view === 'oauth' ? 'on' : ''} onClick={() => setView('oauth')}>OAuth access</button>
      </div>
      {error && <div className="notes" style={{ color: '#e05555' }}>{error}</div>}
      {view === 'tokens' ? (
        <>
          <button className="wide" style={{ marginBottom: 14 }} onClick={handleCreate}>+ New MCP token</button>
          {created && <div className="card"><div className="q" style={{ fontSize: 15 }}>Copy this now — shown once</div>
            <div className="notes" style={{ wordBreak: 'break-all', fontFamily: 'monospace' }}>{created}</div></div>}
          {tokens.length === 0 ? <div className="empty">No personal MCP tokens yet.</div> : tokens.map((t) => (
            <div className="row" key={t.id}>
              <div className="qq">{t.name}</div>
              <div className="aa" style={{ display: 'block' }}>Created {t.created_at.slice(0, 10)}{t.last_used_at ? ` · last used ${t.last_used_at.slice(0, 10)}` : ' · never used'}</div>
              <button style={{ marginTop: 8, fontSize: 12, padding: '6px 10px', minHeight: 'auto' }} onClick={() => handleRevoke(t.id)}>Revoke</button>
            </div>
          ))}
        </>
      ) : (
        <>
          <div className="notes" style={{ marginBottom: 14 }}>OAuth apps request access through the browser approval screen. You can disconnect an approved app here.</div>
          {clients.length === 0 ? <div className="empty">No approved OAuth apps yet.</div> : clients.map((client) => (
            <div className="row" key={client.client_id}>
              <div className="qq">{client.client_name}</div>
              {(() => {
                const expired = Boolean(client.expires_at && new Date(client.expires_at).getTime() <= Date.now() && !client.has_active_access)
                const status = client.revoked_at ? 'Revoked' : expired ? 'Expired' : 'Approved'
                const statusDate = client.revoked_at || (expired ? client.expires_at : client.created_at)
                const disabled = Boolean(client.revoked_at || expired)
                return <>
                  <div className="aa" style={{ display: 'block' }}>
                    {status}{statusDate ? ` ${statusDate.slice(0, 10)}` : ''}
                    {client.expires_at && !expired ? ` · access expires ${client.expires_at.slice(0, 10)}` : ''}
                  </div>
                  <button disabled={disabled} style={{ marginTop: 8, fontSize: 12, padding: '6px 10px', minHeight: 'auto' }} onClick={() => handleDisconnect(client.client_id)}>Disconnect</button>
                </>
              })()}
            </div>
          ))}
        </>
      )}
    </>
  )
}
