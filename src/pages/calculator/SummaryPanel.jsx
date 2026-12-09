import { CATEGORIES } from '../../lib/categories.js'
import { formatBaht } from '../../lib/format.js'
import { BulbIcon } from '../../components/icons.jsx'

// Right-hand column of the calculator.
// shown: which categories already have an answer (by step order).
export default function SummaryPanel({ step, totalSteps, result, shown, tip }) {
  const pct = Math.round(((step + 1) / totalSteps) * 100)
  const total = CATEGORIES.reduce((s, c) => s + (shown[c.key] ? result.monthly[c.key] : 0), 0)
  return (
    <aside className="calc-side">
      <section className="card">
        <h2>Your Progress</h2>
        <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><span style={{ width: pct + '%' }} /></div>
        <p className="muted small">Step {step + 1} of {totalSteps} · {pct}% complete</p>
      </section>
      <section className="card">
        <h2>Expense Summary</h2>
        <ul className="summary-list">
          {CATEGORIES.map((c) => (
            <li key={c.key}>
              <span className="dot" style={{ background: c.color }} />
              <span className="grow">{c.label}</span>
              <strong className={shown[c.key] ? '' : 'muted'}>{shown[c.key] ? formatBaht(result.monthly[c.key]) : '—'}</strong>
            </li>
          ))}
        </ul>
      </section>
      <section className="card total-card">
        <span className="muted small">Estimated Monthly Total</span>
        <strong className="big">{formatBaht(total)}</strong>
        <span className="muted small">Your share, based on what you entered so far</span>
      </section>
      <section className="card tip-card">
        <h2><BulbIcon size={18} /> Quick Tip</h2>
        <p className="tip">{tip}</p>
      </section>
    </aside>
  )
}
