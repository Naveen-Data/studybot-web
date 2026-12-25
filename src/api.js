// Backend lives on the Oracle VM; this app is deployed separately on Vercel.
// Override for local dev: localStorage.setItem('api', 'http://127.0.0.1:8811')
const API = localStorage.getItem('api') || import.meta.env.VITE_API_URL || 'https://140.245.244.245.nip.io'

const getSession = () => localStorage.getItem('session') || ''
const setSession = (t) => (t ? localStorage.setItem('session', t) : localStorage.removeItem('session'))
export const isLoggedIn = () => !!getSession()

async function raw(path, opts) {
  const res = await fetch(API + path, opts)
  return res
}

async function credential(path, username, password, bootstrapKey = '') {
  const res = await raw(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, bootstrap_key: bootstrapKey }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Failed')
  setSession(data.token)
}

export const register = (username, password, bootstrapKey) =>
  credential('/api/auth/register', username, password, bootstrapKey)
export const login = (username, password) => credential('/api/auth/login', username, password)

export async function logout() {
  const session = getSession()
  setSession(null)
  if (session) {
    await raw('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + session },
    }).catch(() => {})
  }
}

async function call(path, opts = {}) {
  const headers = { ...(opts.headers || {}), Authorization: 'Bearer ' + getSession() }
  const res = await fetch(API + path, { ...opts, headers })
  if (res.status === 401) {
    setSession(null)
    window.location.reload() // simplest way back to the login screen
    throw new Error('Session expired')
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `HTTP ${res.status}`)
  }
  return res.json()
}

export const getDue = (topic = '') => call('/api/due?topic=' + encodeURIComponent(topic))
export const getCards = (q, topic = '') =>
  call('/api/cards?q=' + encodeURIComponent(q) + '&topic=' + encodeURIComponent(topic))
export const getTopics = () => call('/api/topics')
export const editCard = (id, fields) =>
  call('/api/cards/' + id, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fields),
  })
export const deleteCard = (id) => call('/api/cards/' + id, { method: 'DELETE' })
export const getStats = () => call('/api/stats')
export const getNotes = (q = '') => call('/api/notes?q=' + encodeURIComponent(q))
export const addNote = (topic, content, tags) =>
  call('/api/notes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, content, tags }),
  })
export const editNote = (id, fields) =>
  call('/api/notes/' + id, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fields),
  })
export const deleteNote = (id) => call('/api/notes/' + id, { method: 'DELETE' })
export const answer = (id, quality) =>
  call('/api/answer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, quality }),
  })

export const getTokens = () => call('/api/tokens')
export const createToken = (name) =>
  call('/api/tokens', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  })
export const revokeToken = (id) => call('/api/tokens/' + id, { method: 'DELETE' })
export const getOAuthClients = () => call('/api/oauth/clients')
export const revokeOAuthClient = (clientId) =>
  call('/api/oauth/clients/' + encodeURIComponent(clientId), { method: 'DELETE' })
export const getOAuthRequest = (requestId) => call('/api/oauth/requests/' + encodeURIComponent(requestId))
export const decideOAuthRequest = (requestId, approved, accessLifetimeDays = 7) =>
  call('/api/oauth/requests/' + encodeURIComponent(requestId) + '/decision', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ approved, access_lifetime_days: accessLifetimeDays }),
  })

// Not routed through call(): a wrong old password is a 401 that means
// "you got the password wrong", not "your session expired" — it must not
// force a logout the way every other 401 in this app does.
export async function changePassword(oldPassword, newPassword) {
  const res = await raw('/api/auth/change-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + getSession() },
    body: JSON.stringify({ old_password: oldPassword, new_password: newPassword }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Failed')
  return data
}

export const apiOrigin = API

export async function getCardImage(image, signal) {
  const res = await raw(image.url, {
    headers: { Authorization: 'Bearer ' + getSession() },
    signal,
    cache: 'no-store',
  })
  if (!res.ok) throw new Error('Image unavailable')
  return res.blob()
}

export const uploadCardImage = (id, file, placement, alt) =>
  call('/api/cards/' + id + '/images?' + new URLSearchParams({ placement, alt }), {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: file,
  })

export const removeCardImage = (id, imageId) =>
  call('/api/cards/' + id + '/images/' + imageId, { method: 'DELETE' })

export const updateCardImage = (id, imageId, placement, alt) =>
  call('/api/cards/' + id + '/images/' + imageId, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ placement, alt }),
  })

export const cardImages = (card) => card.images ?? (card.image ? [card.image] : [])
