import { useRef, useState } from 'react'
import { createToken, getOAuthClients, getTokens, revokeOAuthClient, revokeToken } from './api'
import PageState from './PageState.jsx'
import useResource from './useResource.js'

const tabs = [['tokens', 'Personal tokens'], ['oauth', 'OAuth access']]

function date(value) {
  return value?.slice(0, 10)
}

export default function Tokens() {
  const [view, setView] = useState('tokens')
  const tabList = useRef(null)

  function onTabKey(event) {
    const index = tabs.findIndex(([id]) => id === view)
    const next = { ArrowLeft: 1 - index, ArrowRight: 1 - index, Home: 0, End: 1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    setView(tabs[next][0])
    tabList.current.querySelectorAll('[role="tab"]')[next].focus()
  }

  return (
    <>
      <div className="tabs access-tabs" ref={tabList} role="tablist" aria-label="MCP Access" onKeyDown={onTabKey}>
        {tabs.map(([id, label]) => (
          <button type="button" key={id} role="tab" id={`access-tab-${id}`} aria-controls={`access-panel-${id}`}
            aria-selected={view === id} tabIndex={view === id ? 0 : -1} onClick={() => setView(id)}>{label}</button>
        ))}
      </div>
      <section role="tabpanel" id="access-panel-tokens" aria-labelledby="access-tab-tokens" hidden={view !== 'tokens'} tabIndex={0}>
        <PersonalTokens />
      </section>
      <section role="tabpanel" id="access-panel-oauth" aria-labelledby="access-tab-oauth" hidden={view !== 'oauth'} tabIndex={0}>
        <OAuthAccess />
      </section>
    </>
  )
}

function PersonalTokens() {
  const { data: tokens, error, loading, reload } = useResource(getTokens)
  const [created, setCreated] = useState(null)
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)
  const [pending, setPending] = useState(null)
  const [actionError, setActionError] = useState('')

  async function handleCreate(event) {
    event.preventDefault()
    if (!name.trim()) return
    setPending('create')
    setActionError('')
    try {
      const result = await createToken(name.trim())
      setCreated(result.token)
      setName('')
      setCreating(false)
      reload()
    } catch (error) {
      setActionError(error.message)
    } finally {
      setPending(null)
    }
  }

  async function revoke(id) {
    if (!confirm('Revoke this personal token?')) return
    setPending(id)
    setActionError('')
    try {
      await revokeToken(id)
      reload()
    } catch (error) {
      setActionError(error.message)
    } finally {
      setPending(null)
    }
  }

  return (
    <>
      {!creating && <button type="button" className="btn-primary access-create"
        disabled={pending !== null} onClick={() => setCreating(true)}>New MCP token</button>}
      {creating && <form className="card form-stack" onSubmit={handleCreate}>
        <label className="field">Token name<input required value={name} onChange={(event) => setName(event.target.value)} /></label>
        <div className="action-row">
          <button type="button" className="btn-secondary" disabled={pending !== null} onClick={() => setCreating(false)}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={pending !== null || !name.trim()}>
            {pending === 'create' ? 'Creating…' : 'Create token'}
          </button>
        </div>
      </form>}
      {created && <section className="card">
        <h2>Copy this token now</h2>
        <p className="supporting-text">You can only see it here.</p>
        <code className="token-value">{created}</code>
        <div className="action-row"><button className="btn-compact" onClick={() => setCreated(null)}>Dismiss</button></div>
      </section>}
      {actionError && <p className="editor-error" role="alert">{actionError}</p>}
      <PageState loading={loading} error={error && 'Could not load personal tokens.'} onRetry={reload}
        empty={tokens?.length === 0 ? 'No personal MCP tokens yet.' : null} />
      {tokens?.map((token) => (
        <article className="row" key={token.id}>
          <h2>{token.name}</h2>
          <p className="supporting-text">Created {date(token.created_at)} · {token.last_used_at ? `Last used ${date(token.last_used_at)}` : 'Never used'}</p>
          <button type="button" className="btn-compact btn-danger" disabled={pending !== null} onClick={() => revoke(token.id)}>
            {pending === token.id ? 'Revoking…' : 'Revoke'}
          </button>
        </article>
      ))}
    </>
  )
}

async function loadGrants() {
  const clients = await getOAuthClients()
  return { clients, checkedAt: Date.now() }
}

function grantStatus(client, checkedAt) {
  if (client.revoked_at) return 'Revoked'
  if (Date.parse(client.expires_at) <= checkedAt && !client.has_active_access) return 'Expired'
  return 'Active'
}

function OAuthAccess() {
  const { data, error, loading, reload } = useResource(loadGrants)
  const grants = (data?.clients ?? []).map((client) => ({
    client,
    status: grantStatus(client, data.checkedAt),
  }))
  const groups = [
    { title: 'Active access', grants: grants.filter(({ status }) => status === 'Active') },
    { title: 'History', grants: grants.filter(({ status }) => status !== 'Active') },
  ]
  const [pending, setPending] = useState(null)
  const [actionError, setActionError] = useState('')

  async function disconnect(id) {
    if (!confirm('Disconnect this OAuth app?')) return
    setPending(id)
    setActionError('')
    try {
      await revokeOAuthClient(id)
      reload()
    } catch (error) {
      setActionError(error.message)
    } finally {
      setPending(null)
    }
  }

  return (
    <>
      <p className="supporting-text">Manage apps you approved through the OAuth consent screen.</p>
      {actionError && <p className="editor-error" role="alert">{actionError}</p>}
      <PageState loading={loading} error={error && 'Could not load OAuth access.'} onRetry={reload}
        empty={data && grants.length === 0 ? 'No OAuth apps yet.' : null} />
      {groups.map((group) => group.grants.length > 0 && (
        <section className="grant-group" key={group.title} aria-label={group.title}>
          <h2>{group.title}</h2>
          {group.grants.map(({ client, status }) => (
            <article className="row" key={client.client_id}>
              <h3>{client.client_name}</h3>
              <p className="supporting-text">
                <strong className={`grant-status grant-${status.toLowerCase()}`}>{status}</strong>
                {status === 'Revoked' && ` · ${date(client.revoked_at)}`}
                {status === 'Expired' && ` · ${date(client.expires_at)}`}
                {status === 'Active' && client.created_at && ` · Approved ${date(client.created_at)}`}
                {status === 'Active' && Date.parse(client.expires_at) > data.checkedAt && ` · Expires ${date(client.expires_at)}`}
              </p>
              {status === 'Active' && <button type="button" className="btn-compact btn-danger"
                disabled={pending !== null} onClick={() => disconnect(client.client_id)}>
                {pending === client.client_id ? 'Disconnecting…' : 'Disconnect'}
              </button>}
            </article>
          ))}
        </section>
      ))}
    </>
  )
}
