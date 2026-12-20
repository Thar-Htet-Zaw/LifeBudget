import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { getPlan } from '../lib/storage.js'
import { analyze, isComplete } from '../lib/calc.js'
import { rankPlaces, letterFor } from '../lib/compare.js'
import { simulate } from '../lib/simulate.js'
import YearChart from '../components/YearChart.jsx'
import { CATEGORIES } from '../lib/categories.js'
import { PLAN_TYPES, formatDate } from '../lib/plans.js'
import { formatBaht } from '../lib/format.js'
import DonutChart from '../components/DonutChart.jsx'
import usePlanActions from './plans/usePlanActions.jsx'
import { ArrowLeftIcon, EditIcon, CopyIcon, TrashIcon, CheckIcon } from '../components/icons.jsx'
import { ChartHead } from '../components/ShowValuesToggle.jsx'
import { YearLegend } from '../components/YearChart.jsx'

function ExpenseView({ est }) {
  if (!isComplete(est)) return <div className="card empty-card"><p className="muted">This estimate was saved before it was finished.</p></div>
  const r = analyze(est)
  const parts = CATEGORIES.map((c) => ({ ...c, amount: r.monthly[c.key], share: r.total.typ ? r.monthly[c.key] / r.total.typ : 0 }))
  return (
    <>
      <section className="results-cards two">
        <div className="card stat-card"><div><span className="stat-label">Monthly Total</span><strong className="stat-value">{formatBaht(r.total.typ)}</strong>
          {r.isRange && <span className="stat-note">Best {formatBaht(r.total.min)} · Worst {formatBaht(r.total.max)}</span>}</div></div>
        <div className="card stat-card"><div><span className="stat-label">Yearly Total</span><strong className="stat-value">{formatBaht(r.yearly)}</strong>
          <span className="stat-note">12 months at the typical cost</span></div></div>
      </section>
      <section className="card">
        <ChartHead id="plan-donut" title="Monthly Breakdown" />
        <div className="donut-wrap">
          <DonutChart valuesId="plan-donut" segments={parts} centerTop={formatBaht(r.total.typ)} centerBottom="per month" />
          <ul className="legend">
            {parts.map((c) => (
              <li key={c.key}><span className="dot" style={{ background: c.color }} /><span className="legend-name">{c.label}</span>
                <span className="legend-pct">{Math.round(c.share * 100)}%</span><span className="legend-amt">{formatBaht(c.amount)}</span></li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}

function ComparisonView({ places, estimates }) {
  const ranked = rankPlaces(places, estimates || {}, 'typ')
  return (
    <section className="card">
      <h2>Ranking (typical monthly cost, your share)</h2>
      <ol className="plan-rank">
        {ranked.map((r, i) => (
          <li key={r.place.id} className={i === 0 ? 'best' : ''}>
            <span className="rank-pos">#{i + 1}</span>
            <span className="letter sm" data-i={r.index % 6}>{letterFor(r.index)}</span>
            <span className="grow"><strong>{r.place.name}</strong><span className="muted small">{r.cost.people} {r.cost.people > 1 ? 'people' : 'person'} sharing</span></span>
            <span className="total"><strong>{formatBaht(r.cost.total.typ)}</strong><span className="muted small">{formatBaht(r.cost.total.min)} – {formatBaht(r.cost.total.max).slice(1)}</span></span>
          </li>
        ))}
      </ol>
      <p className="stat-note">“Use my estimate” uses the food and transport costs you had when this plan was saved.</p>
    </section>
  )
}

function SimulationView({ scenario }) {
  const est = scenario?.base?.estimate
  if (!est || !isComplete(est)) return <div className="card empty-card"><p className="muted">This simulation has no base estimate.</p></div>
  const r = simulate(est, scenario)
  const on = [scenario.rent.on && `Rent +${scenario.rent.pct}% / year`, scenario.inflation.on && `Inflation ${scenario.inflation.pct}% / year`,
    scenario.hot.on && `Hot season +${scenario.hot.extraUnits} kWh / month`, scenario.extra.on && `${scenario.extra.items.filter((i) => i.name).length} extra cost(s)`].filter(Boolean)
  return (
    <>
      <section className="results-cards">
        <div className="card stat-card"><div><span className="stat-label">Without changes ({r.n} yrs)</span><strong className="stat-value">{formatBaht(r.originalTotal)}</strong></div></div>
        <div className="card stat-card"><div><span className="stat-label">With scenarios</span><strong className="stat-value accent">{formatBaht(r.simulatedTotal)}</strong></div></div>
        <div className="card stat-card"><div><span className="stat-label">Difference</span><strong className={'stat-value ' + (r.difference > 0 ? 'bad' : 'good')}>{r.difference >= 0 ? '+' : '−'}{formatBaht(Math.abs(r.difference))}</strong></div></div>
      </section>
      <section className="card">
        <ChartHead id="plan-years" title="Cost per year"><YearLegend /></ChartHead>
        <p className="muted small">Based on {scenario.base.name || 'an estimate'} · {on.join(' · ')}</p>
        <YearChart years={r.years} valuesId="plan-years" />
      </section>
    </>
  )
}

export default function PlanView() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [plan, setPlan] = useState(() => getPlan(params.get('id')))
  const actions = usePlanActions((what) => (what === 'deleted' ? navigate('/plans') : setPlan(getPlan(params.get('id')))))

  if (!plan) {
    return (
      <div className="page">
        <h1 className="page-title">Plan not found</h1>
        <div className="card empty-card"><p className="muted">This plan may have been deleted.</p><Link to="/plans" className="btn btn-primary">Back to Saved Plans</Link></div>
      </div>
    )
  }
  const t = PLAN_TYPES[plan.type] || PLAN_TYPES.expense
  return (
    <div className="page">
      <Link to="/plans" className="link-button back-link"><ArrowLeftIcon size={16} /> Saved Plans</Link>
      <header className="page-head-row">
        <div>
          <span className={'plan-type tone-text-' + t.tone}>{t.label}</span>
          <h1 className="page-title">{plan.name}</h1>
          <p className="muted">{plan.note ? plan.note + ' · ' : ''}Updated {formatDate(plan.updatedAt)}</p>
        </div>
        <span className="grow" />
        <div className="actions">
          <button type="button" className="icon-btn labelled" onClick={() => actions.rename(plan)}><EditIcon size={18} /> Rename</button>
          <button type="button" className="icon-btn labelled" onClick={() => { actions.duplicate(plan); navigate('/plans') }}><CopyIcon size={18} /> Duplicate</button>
          <button type="button" className="icon-btn labelled danger" onClick={() => actions.remove(plan)}><TrashIcon size={18} /> Delete</button>
        </div>
      </header>

      {plan.type === 'comparison' ? <ComparisonView places={plan.estimate?.places || []} estimates={plan.estimate?.estimates} />
        : plan.type === 'simulation' ? <SimulationView scenario={plan.estimate?.scenario} />
        : <ExpenseView est={plan.estimate} />}

      <section className="card next-steps">
        <div className="grow">
          <h2>Use this plan</h2>
          <p className="muted small">Load it into the {{ comparison: 'Comparison', simulation: 'Simulation' }[plan.type] || 'Expense Calculator'} to change it. You can then update this plan or save a new one.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => actions.use(plan)}><CheckIcon size={18} /> Use this plan</button>
      </section>
      {actions.dialogs}
    </div>
  )
}
