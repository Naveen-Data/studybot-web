import { format } from './pomodoro'

export default function Pomodoro({ pomo }) {
  const { phase, running, remaining, sessions, workMin, breakMin, total, start, pause, reset, setWorkMin, setBreakMin } = pomo
  const title = phase === 'work' ? 'Focus session' : 'Break'

  return (
    <section className={`card focus-panel focus-${phase}`} aria-labelledby="focus-title">
      <h2 id="focus-title">{title}</h2>
      <div className="focus-time">{format(remaining)}</div>
      <progress className="focus-progress" aria-label={`${title} progress`} max={total || 1}
        value={Math.max(0, total - remaining)} />
      <div className="action-row focus-actions">
        {running ? <button className="btn-primary" onClick={pause}>Pause</button> :
          <button className="btn-primary" onClick={start}>{remaining === total ? 'Start' : 'Resume'}</button>}
        <button className="btn-secondary" onClick={reset}>Reset</button>
      </div>
      <p className="supporting-text">{sessions} focus session{sessions === 1 ? '' : 's'} completed today</p>
      <div className="editor-fields focus-fields">
        <label className="field">Focus (min)
          <input type="number" min={1} max={180} value={workMin} disabled={running}
            aria-describedby={running ? 'focus-duration-help' : undefined}
            onChange={(event) => setWorkMin(Math.max(1, Math.min(180, Number(event.target.value) || 1)))} />
        </label>
        <label className="field">Break (min)
          <input type="number" min={1} max={60} value={breakMin} disabled={running}
            aria-describedby={running ? 'focus-duration-help' : undefined}
            onChange={(event) => setBreakMin(Math.max(1, Math.min(60, Number(event.target.value) || 1)))} />
        </label>
      </div>
      {running && <p className="supporting-text" id="focus-duration-help">Pause to change the durations.</p>}
    </section>
  )
}
