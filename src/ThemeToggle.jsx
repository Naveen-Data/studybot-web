import { useEffect, useState, useSyncExternalStore } from 'react'

const themeKey = 'studybot-theme'
const lightPreference = window.matchMedia('(prefers-color-scheme: light)')

function readPreference() {
  try {
    const value = localStorage.getItem(themeKey)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

function subscribeToSystemTheme(callback) {
  lightPreference.addEventListener('change', callback)
  return () => lightPreference.removeEventListener('change', callback)
}

export default function ThemeToggle() {
  const [preference, setPreference] = useState(readPreference)
  const systemTheme = useSyncExternalStore(subscribeToSystemTheme, () => lightPreference.matches ? 'light' : 'dark')
  const theme = preference ?? systemTheme
  const nextTheme = theme === 'light' ? 'dark' : 'light'
  const label = `Switch to ${nextTheme} mode`

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]').content = theme === 'light' ? '#f7f8fa' : '#0b0d10'
  }, [theme])

  function toggleTheme() {
    setPreference(nextTheme)
    try { localStorage.setItem(themeKey, nextTheme) } catch {}
  }

  return (
    <button type="button" className="btn-secondary app-header-button theme-toggle"
      aria-label={label} title={label} onClick={toggleTheme}>
      <span aria-hidden="true">{nextTheme === 'light' ? '☀︎' : '☾'}</span>
    </button>
  )
}
