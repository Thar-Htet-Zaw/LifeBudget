import { useCallback, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { loadEstimate, saveEstimate, savePlan, getActivePlan, getPlan, updatePlan, setActivePlan, clearActivePlan, saveStep } from '../lib/storage.js'
import { analyze, isComplete, budgetStatus } from '../lib/calc.js'
import { CATEGORIES, PERIODS } from '../lib/categories.js'
import { formatBaht } from '../lib/format.js'
import DonutChart from '../components/DonutChart.jsx'
import ProjectionChart from '../components/ProjectionChart.jsx'
import SavePlanDialog from '../components/SavePlanDialog.jsx'
import { WalletIcon, CalendarIcon, CheckIcon, AlertIcon, ArrowLeftIcon, CompareIcon, SlidersIcon, SaveIcon } from '../components/icons.jsx'
import { Note } from '../components/forms.jsx'
import { ChartHead } from '../components/ShowValuesToggle.jsx'
import { shareEstimatePlace } from '../lib/cloud.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import { useStartNew } from '../components/StartNew.jsx'
import { emptyEstimate } from '../lib/calc.js'

export default function Results() {
  const [est, setEst] = useState(loadEstimate)
  const [budgetText, setBudgetText] = useState(est.budget)
  const [saving, setSaving] = useState(false)
  const { user } = useAuth()
  // Logged-in users: also add the named accommodation to community suggestions.
  const share = () => { if (user) shareEstimatePlace(est) }
  const [saved, setSaved] = useState(null)
  const [active, setActive] = useState(() => { const a = getActivePlan(); return a?.type === 'expense' ? getPlan(a.id) : null })
  const navigate = useNavigate()
  const startNew = useStartNew({
    what: 'estimate', active, current: est,
    openSave: () => setSaving(true),
    update: () => { updatePlan(active.id, { estimate: est }); share() },
    reset: () => { saveEstimate(emptyEstimate()); saveStep(0); clearActivePlan(); navigate('/calculator') },
  })
  const { cancelSave } = startNew
  const closeDialog = useCallback(() => { setSaving(false); cancelSave() }, [cancelSave])

  if (!isComplete(est)) {
    return (
      <div className="page">
        <h1 className="page-title">Your Results</h1>
        <div className="card empty-card">
          <p className="empty-title">Your estimate isn't finished yet</p>
          <p className="muted">Complete the Expense Calculator to see your monthly cost, breakdown and projection.</p>
          <Link className="btn btn-primary" to="/calculator">Go to the calculator</Link>
        </div>
      </div>
    )
  }

  const r = analyze(est)
  const status = budgetStatus(est, r.total.typ)
  const breakdown = CATEGORIES.map((c) => ({ ...c, amount: r.monthly[c.key], share: r.total.typ > 0 ? r.monthly[c.key] / r.total.typ : 0 }))
  const bars = PERIODS.map((p) => ({
    label: p.label,
    total: r.total.typ * p.months,
    segments: CATEGORIES.map((c) => ({ key: c.key, label: c.label, color: c.color, value: r.monthly[c.key] * p.months })),
  }))

  function applyBudget(text) {
    setBudgetText(text)
    const next = { ...est, budget: text }
    setEst(next)
    saveEstimate(next)
  }

  return (
    <div className="page">
      <header>
        <h1 className="page-title">Your Results</h1>
        <p className="muted">Your estimated cost of living, based on your answers.</p>
      </header>

      <section className="results-cards">
        <div className="card stat-card">
          <span className="icon-circle tone-blue"><WalletIcon size={22} /></span>
          <div>
            <span className="stat-label">Monthly Total</span>
            <strong className="stat-value">{formatBaht(r.total.typ)}</strong>
            {r.isRange && <span className="stat-note">Best {formatBaht(r.total.min)} · Worst {formatBaht(r.total.max)}</span>}
          </div>
        </div>
        <div className="card stat-card">
          <span className="icon-circle tone-blue"><CalendarIcon size={22} /></span>
          <div>
            <span className="stat-label">Yearly Total</span>
            <strong className="stat-value">{formatBaht(r.yearly)}</strong>
            <span className="stat-note">12 months at the typical cost</span>
          </div>
        </div>
        <div className="card stat-card budget-card">
          <span className={'icon-circle ' + (!status ? 'tone-blue' : status.difference >= 0 ? 'tone-green' : 'tone-red')}>
            {status && status.difference < 0 ? <AlertIcon size={22} /> : <CheckIcon size={22} />}
          </span>
          <div className="grow">
            <label className="stat-label" htmlFor="budget">Monthly budget (optional)</label>
            <div className="input compact"><input id="budget" inputMode="numeric" placeholder="e.g. 15,000" value={budgetText}
              onChange={(e) => applyBudget(e.target.value.replace(/[^\d.,]/g, ''))} /><span className="suffix">THB</span></div>
            {status && (
              <span className={'stat-note ' + (status.difference >= 0 ? 'good' : 'bad')}>
                {status.difference >= 0 ? `Within budget · ${formatBaht(status.difference)} left` : `Over budget by ${formatBaht(-status.difference)}`}
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="chart-row">
        <div className="card">
          <ChartHead id="results-donut" title="Monthly Breakdown" />
          <div className="donut-wrap">
            <DonutChart valuesId="results-donut" segments={breakdown} centerTop={formatBaht(r.total.typ)} centerBottom="per month" />
            <ul className="legend">
              {breakdown.map((c) => (
                <li key={c.key}>
                  <span className="dot" style={{ background: c.color }} />
                  <span className="legend-name">{c.label}</span>
                  <span className="legend-pct">{Math.round(c.share * 100)}%</span>
                  <span className="legend-amt">{formatBaht(c.amount)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="card">
          <ChartHead id="results-projection" title="Long-Term Projection" />
          <ProjectionChart bars={bars} valuesId="results-projection" />
          <p className="stat-note">4-year total: {formatBaht(r.total.typ * 48)} (constant prices, estimate).</p>
        </div>
      </section>

      {saved && <Note kind="ok">{saved.updated ? 'Updated' : 'Saved'} “{saved.name}”. <Link to="/plans" className="link-button">Open Saved Plans</Link></Note>}

      <section className="card next-steps">
        <div className="grow">
          <h2>What would you like to do next?</h2>
          <p className="muted small">Your estimate is saved automatically in this browser.</p>
        </div>
        <div className="actions">
          <Link to="/calculator?step=3" className="btn btn-ghost"><ArrowLeftIcon size={18} /> Edit Answers</Link>
          <Link to="/comparison" className="btn btn-ghost"><CompareIcon size={18} /> Compare</Link>
          <Link to="/simulation" className="btn btn-ghost"><SlidersIcon size={18} /> Run Simulation</Link>
          {startNew.button}
          {active ? (
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setSaving(true)}><SaveIcon size={18} /> Save as new plan</button>
              <button type="button" className="btn btn-primary" onClick={() => { const p = updatePlan(active.id, { estimate: est }); share(); setActive(p); setSaved({ ...p, updated: true }) }}>
                <SaveIcon size={18} /> Update “{active.name.length > 24 ? active.name.slice(0, 22) + '…' : active.name}”
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => setSaving(true)}><SaveIcon size={18} /> Save as Plan</button>
          )}
        </div>
      </section>

      <SavePlanDialog open={saving} defaultName={est.accommodation.name?.trim() ? `${est.accommodation.name.trim()} plan` : 'My living cost plan'} onClose={closeDialog}
        onSave={({ name, note }) => { const p = savePlan({ name, note, estimate: est }); share(); setActivePlan(p.id, 'expense'); setActive(p); setSaved(p); setSaving(false); startNew.afterSave() }} />
      {startNew.dialog}
    </div>
  )
}
