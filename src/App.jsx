import { useEffect, useRef, useState } from 'react'
import Review from './Review.jsx'
import Browse from './Browse.jsx'
import Stats from './Stats.jsx'
import Notes from './Notes.jsx'
import Tokens from './Tokens.jsx'
import Pomodoro from './Pomodoro.jsx'
import Login from './Login.jsx'
import OAuthConsent from './OAuthConsent.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import { isLoggedIn, logout } from './api'
import { format, usePomodoro } from './pomodoro'

const TABS = [
  ['review', 'Review'],
  ['browse', 'Browse'],
  ['stats', 'Stats'],
  ['notes', 'Notes'],
  ['focus', 'Focus'],
  ['tokens', 'MCP Access'],
]
const TITLES = Object.fromEntries(TABS)

export default function App() {
  const [authed, setAuthed] = useState(isLoggedIn())
  const [tab, setTab] = useState('review')
  const [count, setCount] = useState('')
  const [panelOpen, setPanelOpen] = useState(false)
  const menu = useRef(null)
  const nav = useRef(null)

  useEffect(() => {
    if (!panelOpen) return
    nav.current?.querySelector('[aria-current="page"]')?.focus()
    function onKey(event) {
      if (event.key === 'Escape') {
        setPanelOpen(false)
        menu.current?.focus()
      }
      if (event.key === 'Tab') {
        const destinations = nav.current.querySelectorAll('button')
        const first = destinations[0]
        const last = destinations[destinations.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [panelOpen])

  // Called unconditionally (before the auth early-return) so the timer keeps
  // running across tab switches — it's a sibling of every tab, not owned by
  // the Focus tab alone, which would kill it on unmount every time you left.
  const pomo = usePomodoro()

  if (!authed) return <Login onSuccess={() => setAuthed(true)} />
  if (window.location.pathname === '/oauth/consent') return <OAuthConsent />

  function closePanel() {
    setPanelOpen(false)
    menu.current?.focus()
  }

  function go(t) {
    setTab(t)
    if (panelOpen) closePanel()
  }

  return (
    <>
      <header className="app-header">
        <span className="app-header-title">
          <button ref={menu} className="icon-btn" aria-label="Menu" aria-expanded={panelOpen}
            aria-controls="studybot-navigation" onClick={() => panelOpen ? closePanel() : setPanelOpen(true)}>
            ☰
          </button>
          <b>{TITLES[tab]}</b>
        </span>
        <span className="app-header-actions">
          {pomo.running && (
            <button
              onClick={() => go('focus')}
              style={{
                height: 32, padding: '0 10px', minHeight: 'auto', fontSize: 12, fontVariantNumeric: 'tabular-nums',
                color: pomo.phase === 'work' ? 'var(--accent)' : 'var(--success)',
                borderColor: pomo.phase === 'work' ? 'var(--accent)' : 'var(--success)',
              }}
            >
              {pomo.phase === 'work' ? '🍅' : '☕'} {format(pomo.remaining)}
            </button>
          )}
          <span id="count">{tab === 'review' ? count : ''}</span>
          <ThemeToggle />
          <button
            className="app-header-button"
            onClick={() => {
              logout()
              setAuthed(false)
            }}
          >
            Log out
          </button>
        </span>
      </header>
      <main inert={panelOpen}>
        {tab === 'review' && <Review setCount={setCount} />}
        {tab === 'browse' && <Browse />}
        {tab === 'stats' && <Stats />}
        {tab === 'notes' && <Notes />}
        {tab === 'focus' && <Pomodoro pomo={pomo} />}
        {tab === 'tokens' && <Tokens />}
      </main>

      {panelOpen && <div className="panel-backdrop" aria-hidden="true" onClick={closePanel} />}
      <nav ref={nav} id="studybot-navigation" aria-label="StudyBot" inert={!panelOpen} className={panelOpen ? 'open' : ''}>
        {TABS.map(([id, label]) => (
          <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>
            {label}
          </button>
        ))}
      </nav>
    </>
  )
}
