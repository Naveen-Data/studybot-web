import { useState } from 'react'
import { login, register } from './api'

export default function Login({ onSuccess }) {
  // The server accepts the one-time owner registration, then requires login.
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [bootstrapKey, setBootstrapKey] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    if (mode === 'register' && password !== confirm) {
      setError('Passwords do not match')
      return
    }
    setError('')
    setBusy(true)
    try {
      await (mode === 'register' ? register(username, password, bootstrapKey) : login(username, password))
      onSuccess()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card" style={{ maxWidth: 320, margin: '80px auto' }}>
      <div className="q" style={{ marginBottom: 16 }}>
        {mode === 'register' ? 'Create your account' : 'Log in'}
      </div>
      <form onSubmit={submit}>
        <input
          placeholder="Username"
          autoFocus
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <input
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {mode === 'register' && (
          <>
            <input
              placeholder="Owner setup key"
              type="password"
              value={bootstrapKey}
              onChange={(e) => setBootstrapKey(e.target.value)}
            />
            <input
              placeholder="Confirm password"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
            <div className="notes">The owner setup key is configured by the server and can only be used once.</div>
          </>
        )}
        {error && <div className="notes" style={{ color: '#e05555' }}>{error}</div>}
        <button className="wide" type="submit" disabled={busy}>
          {mode === 'register' ? 'Create account' : 'Log in'}
        </button>
      </form>
      <div className="notes" style={{ marginTop: 12, textAlign: 'center' }}>
        {mode === 'register' ? (
          <>
            Already have an account?{' '}
            <a href="#" onClick={(e) => { e.preventDefault(); setError(''); setMode('login') }}>
              Log in
            </a>
          </>
        ) : (
          <>
            Need an account?{' '}
            <a href="#" onClick={(e) => { e.preventDefault(); setError(''); setMode('register') }}>
              Register
            </a>
          </>
        )}
      </div>
    </div>
  )
}
