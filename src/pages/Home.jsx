import { useState } from 'react'
import { Link } from 'react-router-dom'
import { loadEstimate, saveEstimate, clearEstimate } from '../lib/storage.js'
import { analyze, isComplete, budgetStatus, emptyEstimate } from '../lib/calc.js'
import { formatBaht } from '../lib/format.js'
import { CATEGORIES, PERIODS } from '../lib/categories.js'
import DonutChart from '../components/DonutChart.jsx'
import ProjectionChart from '../components/ProjectionChart.jsx'
import { CalculatorIcon, CompareIcon, SlidersIcon, ChartIcon, ArrowRightIcon, BulbIcon, InfoIcon } from '../components/icons.jsx'
import { ChartHead } from '../components/ShowValuesToggle.jsx'

const FEATURES = [
  { to: '/calculator', title: 'Calculate Your Expenses', text: 'Enter your monthly and daily costs to get a clear breakdown.', Icon: CalculatorIcon, tone: 'blue' },
  { to: '/comparison', title: 'Compare Accommodations', text: 'See which place fits your budget and lifestyle better.', Icon: CompareIcon, tone: 'green' },
  { to: '/simulation', title: 'Run a Simulation', text: 'Try different scenarios and see how they affect your future costs.', Icon: SlidersIcon, tone: 'purple' },
  { to: '/calculator/results', title: 'View Your Results', text: 'Check your totals, breakdowns and long-term projections.', Icon: ChartIcon, tone: 'orange' },
]

// The example used in the Figma design (only offered in dev mode).
function sampleEstimate() {
  const e = emptyEstimate()
  Object.assign(e.accommodation, { rent: '12000', people: '2', waterRate: '18', waterUsage: '12', elecRate: '4.5', elecUsage: '270' })
  e.food.mode = 'mixed'
  Object.assign(e.food.mixed, { meals: '3', cost: '50', eatOutDays: '15', cookDays: '15', groceryPerDay: '100' })
  Object.assign(e.transport.walk, { on: true, days: '6' })
  Object.assign(e.transport.bike, { on: true, days: '4', rented: true, fee: '300' })
  Object.assign(e.transport.bus, { on: true, days: '12', trips: '2', cost: '15' })
  Object.assign(e.transport.rail, { on: true, days: '8', trips: '2', cost: '40' })
  e.budget = '15000'
  return e
}

function summarize(est) {
  const r = analyze(est)
  const total = r.total.typ
  return {
    monthlyTotal: total,
    yearlyTotal: r.yearly,
    breakdown: CATEGORIES.map((c) => ({ ...c, amount: r.monthly[c.key], share: total > 0 ? r.monthly[c.key] / total : 0 })),
    projection: PERIODS.map((p) => ({ label: p.label, total: total * p.months, segments: CATEGORIES.map((c) => ({ key: c.key, label: c.label, color: c.color, value: r.monthly[c.key] * p.months })) })),
    budget: budgetStatus(est, total),
  }
}

export default function Home() {
  const [est, setEst] = useState(loadEstimate)
  const complete = isComplete(est)
  const summary = complete ? summarize(est) : null

  function showSample() {
    const s = sampleEstimate()
    saveEstimate(s)
    setEst(s)
  }
  function reset() {
    clearEstimate()
    setEst(emptyEstimate())
  }

  return (
    <div className="page">
      {/* Hero */}
      <section className="hero">
        <div className="hero-text">
          <h1>Welcome to LifeBudget</h1>
          <p>Plan your living costs, compare options, and build a smarter financial future.</p>
          <Link to="/calculator" className="btn btn-primary">
            <CalculatorIcon size={18} />
            {complete ? 'Update Your Estimate' : 'Start Calculating'}
            <ArrowRightIcon size={18} />
          </Link>
        </div>
        <div className="hero-art" aria-hidden="true">
          <span className="hero-tag">Better planning for a brighter student life</span>
          <svg width="340" height="150" viewBox="0 0 340 150">
            <rect x="20" y="70" width="60" height="80" fill="#8fb0d9" />
            <rect x="90" y="40" width="70" height="110" fill="#f3d9b8" />
            <rect x="170" y="60" width="55" height="90" fill="#b9d0ea" />
            <rect x="235" y="20" width="80" height="130" fill="#f0cfa6" />
            <g fill="#4f7fd0" opacity=".8">
              <rect x="32" y="84" width="10" height="10" /><rect x="52" y="84" width="10" height="10" />
              <rect x="32" y="106" width="10" height="10" /><rect x="52" y="106" width="10" height="10" />
              <rect x="102" y="54" width="12" height="12" /><rect x="128" y="54" width="12" height="12" />
              <rect x="102" y="82" width="12" height="12" /><rect x="128" y="82" width="12" height="12" />
              <rect x="248" y="36" width="14" height="14" /><rect x="276" y="36" width="14" height="14" />
              <rect x="248" y="68" width="14" height="14" /><rect x="276" y="68" width="14" height="14" />
              <rect x="248" y="100" width="14" height="14" /><rect x="276" y="100" width="14" height="14" />
            </g>
            <circle cx="12" cy="132" r="16" fill="#6db36d" /><circle cx="228" cy="134" r="14" fill="#6db36d" />
          </svg>
        </div>
      </section>

      {/* Four shortcuts */}
      <section className="feature-grid">
        {FEATURES.map(({ to, title, text, Icon, tone }) => (
          <Link key={to} to={to} className="card feature-card">
            <span className={`icon-circle tone-${tone}`}><Icon size={22} /></span>
            <h3>{title}</h3>
            <p className="muted">{text}</p>
            <span className="feature-arrow"><ArrowRightIcon size={18} /></span>
          </Link>
        ))}
      </section>

      <div className="home-columns">
        {/* Quick overview: guidance first, numbers only after an estimate exists */}
        <section className="card overview">
          <h2>Quick Overview</h2>

          {!summary && (
            <div className="empty-state">
              <span className="icon-circle tone-blue"><InfoIcon size={22} /></span>
              <div>
                <p className="empty-title">No estimate yet</p>
                <p className="muted">
                  Enter your accommodation, water and electricity, food and transportation costs.
                  Your totals, breakdown and projection will appear here.
                </p>
                <div className="empty-actions">
                  <Link to="/calculator" className="btn btn-primary btn-sm">Start your estimate</Link>
                  {import.meta.env.DEV && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={showSample}>
                      Preview with sample data
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {summary && (
            <>
              <div className="stat-row">
                <div className="stat">
                  <span className="stat-label">Estimated Monthly Cost</span>
                  <strong className="stat-value">{formatBaht(summary.monthlyTotal)}</strong>
                </div>
                <div className="stat">
                  <span className="stat-label">Estimated Yearly Cost</span>
                  <strong className="stat-value">{formatBaht(summary.yearlyTotal)}</strong>
                  <span className="stat-note">Monthly × 12, constant prices</span>
                </div>
                {summary.budget && (
                  <div className="stat">
                    <span className="stat-label">Budget Status</span>
                    <strong className={'stat-value ' + (summary.budget.difference >= 0 ? 'good' : 'bad')}>
                      {summary.budget.difference >= 0 ? 'Good' : 'Over'}
                    </strong>
                    <span className="stat-note">
                      {summary.budget.difference >= 0
                        ? `${formatBaht(summary.budget.difference)} left of ${formatBaht(summary.budget.budget)}`
                        : `${formatBaht(-summary.budget.difference)} over ${formatBaht(summary.budget.budget)}`}
                    </span>
                  </div>
                )}
              </div>

              <div className="chart-row">
                <div className="chart-box">
                  <ChartHead id="home-donut" as="h3" title="Expense Breakdown (Monthly)" />
                  <div className="donut-wrap">
                    <DonutChart
                      valuesId="home-donut"
                      segments={summary.breakdown}
                      centerTop={formatBaht(summary.monthlyTotal)}
                      centerBottom="per month"
                    />
                    <ul className="legend">
                      {summary.breakdown.map((c) => (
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
                <div className="chart-box">
                  <ChartHead id="home-projection" as="h3" title="Long-Term Projection" />
                  <ProjectionChart bars={summary.projection} valuesId="home-projection" />
                  <p className="stat-note">Total cost in baht, assuming constant prices.</p>
                </div>
              </div>

              <p className="footnote">
                All figures are estimates based on the values you entered.{' '}
                {import.meta.env.DEV && (
                  <button type="button" className="link-button" onClick={reset}>Clear data</button>
                )}
              </p>
            </>
          )}
        </section>

        {/* Side panel */}
        <aside className="side">
          <section className="card tip-card">
            <h2><BulbIcon size={18} /> Quick Tip</h2>
            <p className="tip">
              Not sure about the exact rent? Use a minimum–maximum range and LifeBudget
              will show you the minimum, typical and maximum scenarios.
            </p>
          </section>
          <section className="card">
            <h2>What you will enter</h2>
            <ul className="category-list">
              {CATEGORIES.map((c) => (
                <li key={c.key}><span className="dot" style={{ background: c.color }} />{c.label}</li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  )
}
