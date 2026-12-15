import { useState } from 'react'
import { Link } from 'react-router-dom'
import { loadPlans } from '../lib/storage.js'
import { planSummary, PLAN_TYPES, formatDate } from '../lib/plans.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import usePlanActions from './plans/usePlanActions.jsx'
import PlanMenu from './plans/PlanMenu.jsx'
import { Note } from '../components/forms.jsx'
import { SearchIcon, CalculatorIcon, CompareIcon, SlidersIcon, ArrowRightIcon, FileIcon, BulbIcon, PlusIcon } from '../components/icons.jsx'

const ICONS = { expense: CalculatorIcon, comparison: CompareIcon, simulation: SlidersIcon }
const TABS = [['all', 'All Plans'], ['expense', 'Expense Plans'], ['comparison', 'Comparisons'], ['simulation', 'Simulations']]

export default function SavedPlans() {
  const { cloudEnabled, user } = useAuth()
  const [plans, setPlans] = useState(loadPlans)
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('all')
  const [flash, setFlash] = useState('')
  const actions = usePlanActions((what) => { setPlans(loadPlans()); if (what === 'deleted') setFlash('Plan deleted.') })

  const q = query.trim().toLowerCase()
  const count = (t) => plans.filter((p) => t === 'all' || p.type === t).length
  const shown = plans.filter((p) => (tab === 'all' || p.type === tab) && (!q || p.name.toLowerCase().includes(q) || (p.note || '').toLowerCase().includes(q)))
  const recent = [...plans].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')).slice(0, 3)

  return (
    <div className="page">
      <header className="page-head-row">
        <div>
          <h1 className="page-title">Saved Plans</h1>
          <p className="muted">Revisit, rename and reuse the plans you have saved.</p>
        </div>
        <span className="grow" />
        <div className="new-plan">
          <Link to="/calculator" className="btn btn-primary"><PlusIcon size={18} /> New expense plan</Link>
          <Link to="/comparison" className="btn btn-ghost"><PlusIcon size={18} /> New comparison</Link>
        </div>
      </header>

      {cloudEnabled && !user && plans.length > 0 && (
        <Note>Your plans are saved in this browser only. <Link to="/signup" className="link-button">Create a free account</Link> to keep them safe and use them on any device.</Note>
      )}
      {flash && <Note kind="ok">{flash}</Note>}

      {plans.length === 0 ? (
        <div className="card empty-card centered">
          <span className="icon-circle tone-blue big"><FileIcon size={28} /></span>
          <p className="empty-title">No saved plans yet</p>
          <p className="muted">Plans you save from the Expense Calculator, Comparison or Simulation will appear here.</p>
          <div className="empty-actions">
            <Link to="/calculator" className="btn btn-primary">Start an expense plan</Link>
            <Link to="/comparison" className="btn btn-ghost">Compare accommodations</Link>
          </div>
        </div>
      ) : (
        <>
          <div className="input search-box">
            <SearchIcon size={18} />
            <input aria-label="Search plans" placeholder="Search plans…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="filter-tabs" role="tablist" aria-label="Plan type">
            {TABS.map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
                {label} ({count(k)})
              </button>
            ))}
          </div>

          <div className="calc-columns">
            <div>
              {shown.length === 0 ? (
                <div className="card empty-card"><p className="empty-title">No plans match</p><p className="muted">Try a different search or tab.</p></div>
              ) : (
                <div className="plan-grid">
                  {shown.map((p) => {
                    const t = PLAN_TYPES[p.type] || PLAN_TYPES.expense
                    const Icon = ICONS[p.type] || FileIcon
                    const s = planSummary(p)
                    return (
                      <article key={p.id} className="card plan-card">
                        <div className="plan-card-head">
                          <span className={'icon-circle tone-' + t.tone}><Icon size={20} /></span>
                          <div className="grow">
                            <h2>{p.name}</h2>
                            <span className={'plan-type tone-text-' + t.tone}>{t.label}</span>
                          </div>
                          <PlanMenu plan={p} actions={actions} />
                        </div>
                        <strong className="plan-value">{s.value}</strong>
                        {s.detail && <span className="muted small">{s.detail}</span>}
                        {p.note && <p className="plan-note">{p.note}</p>}
                        <div className="plan-foot">
                          <span className="muted small">Updated {formatDate(p.updatedAt)}</span>
                          <span className="grow" />
                          <button type="button" className="link-button strong" onClick={() => actions.open(p)}>Open <ArrowRightIcon size={16} /></button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>
            <aside className="calc-side">
              <section className="card">
                <h2>Quick Summary</h2>
                <ul className="summary-list">
                  <li><span className="grow">Total plans</span><strong>{plans.length}</strong></li>
                  <li><span className="grow">Expense plans</span><strong>{count('expense')}</strong></li>
                  <li><span className="grow">Comparisons</span><strong>{count('comparison')}</strong></li>
                  <li><span className="grow">Simulations</span><strong>{count('simulation')}</strong></li>
                </ul>
              </section>
              <section className="card">
                <h2>Recent Plans</h2>
                <ul className="recent-list">
                  {recent.map((p) => (
                    <li key={p.id}><button type="button" className="link-button plain" onClick={() => actions.open(p)}>{p.name}</button></li>
                  ))}
                </ul>
              </section>
              <section className="card tip-card">
                <h2><BulbIcon size={18} /> Tip</h2>
                <p className="tip">Name plans by semester or place so they are easy to find later.</p>
              </section>
            </aside>
          </div>
        </>
      )}
      {actions.dialogs}
    </div>
  )
}
