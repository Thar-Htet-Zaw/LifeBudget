import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { NumberField, Segmented, Note, Toggle, SelectField } from '../components/forms.jsx'
import SavePlanDialog from '../components/SavePlanDialog.jsx'
import YearChart from '../components/YearChart.jsx'
import { emptyScenario, newExtra, simulate, validateScenario, SIM_CATEGORIES, MAX_YEARS, HOT_MONTHS, hotSeasonYearly } from '../lib/simulate.js'
import { analyze, isComplete } from '../lib/calc.js'
import { loadEstimate, loadPlans, getPlan, loadSimulation, saveSimulation, savePlan, updatePlan, getActivePlan, setActivePlan, clearActivePlan } from '../lib/storage.js'
import { useStartNew } from '../components/StartNew.jsx'
import { formatBaht } from '../lib/format.js'
import { ArrowRightIcon, ArrowLeftIcon, PlusIcon, TrashIcon, SaveIcon, InfoIcon } from '../components/icons.jsx'
import { ChartHead } from '../components/ShowValuesToggle.jsx'
import { YearLegend } from '../components/YearChart.jsx'

const TABS = [{ value: 'scenarios', label: 'Scenarios' }, { value: 'results', label: 'Results' }, { value: 'comparison', label: 'Comparison' }]

// Which estimate the simulation starts from.
function resolveBase(sc) {
  if (sc.base.kind === 'plan') {
    const p = getPlan(sc.base.planId)
    if (p && p.type === 'expense' && isComplete(p.estimate)) return { estimate: p.estimate, name: p.name }
  }
  if (sc.base.kind === 'snapshot' && sc.base.estimate && isComplete(sc.base.estimate)) return { estimate: sc.base.estimate, name: sc.base.name || 'Saved copy' }
  const est = loadEstimate()
  return isComplete(est) ? { estimate: est, name: 'Current estimate' } : null
}

function Scenario({ title, desc, on, onToggle, children, source }) {
  return (
    <div className={'option-card' + (on ? ' on' : '')}>
      <div className="option-head static">
        <span><strong>{title}</strong><span className="muted small">{desc}</span></span>
        <Toggle checked={on} onChange={onToggle} label={title} />
      </div>
      {on && <div className="option-body">{children}{source && <p className="source-note"><InfoIcon size={14} /> {source}</p>}</div>}
    </div>
  )
}

export default function Simulation() {
  const [params] = useSearchParams()
  const [sc, setSc] = useState(() => loadSimulation() || emptyScenario())
  const [tab, setTab] = useState(params.get('tab') === 'results' ? 'results' : 'scenarios')
  const [showErrors, setShowErrors] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(null)
  const [active, setActive] = useState(() => { const a = getActivePlan(); return a?.type === 'simulation' ? getPlan(a.id) : null })
  const startNew = useStartNew({
    what: 'simulation', active,
    current: () => planData(), // planData is defined below; only called on click
    openSave: () => setSaving(true),
    update: () => updatePlan(active.id, { estimate: planData() }),
    reset: () => {
      setSc(emptyScenario()); clearActivePlan(); setActive(null); setSaved(null)
      setShowErrors(false); setTab('scenarios'); window.scrollTo(0, 0)
    },
  })
  const { cancelSave } = startNew
  const closeDialog = useCallback(() => { setSaving(false); cancelSave() }, [cancelSave])
  useEffect(() => saveSimulation(sc), [sc])

  const base = resolveBase(sc)
  const expensePlans = loadPlans().filter((p) => p.type === 'expense' && isComplete(p.estimate))
  const current = loadEstimate()

  if (!base) {
    return (
      <div className="page">
        <h1 className="page-title">Simulation</h1>
        <div className="card empty-card">
          <p className="empty-title">Start with an expense estimate</p>
          <p className="muted">A simulation shows how your costs change over the years, so it needs your monthly costs first.</p>
          <Link to="/calculator" className="btn btn-primary">Go to the Expense Calculator</Link>
        </div>
      </div>
    )
  }

  const est = base.estimate
  const allErrors = validateScenario(est, sc)
  const errors = showErrors ? allErrors : {}
  const valid = Object.keys(allErrors).length === 0
  const result = simulate(est, valid ? sc : { ...sc, rent: { on: false }, inflation: { on: false }, hot: { on: false }, extra: { on: false, items: [] } })
  const monthly = analyze(est).total.typ
  const set = (patch) => setSc((s) => ({ ...s, ...patch }))
  const setItem = (i, patch) => set({ extra: { ...sc.extra, items: sc.extra.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) } })

  function goResults() {
    if (!valid) { setShowErrors(true); return }
    setTab('results')
  }
  function changeTab(t) { if (t === 'scenarios') return setTab(t); goResults(); if (valid) setTab(t) }

  const baseOptions = [
    ...(isComplete(current) ? [{ value: 'current', label: `Current estimate (${formatBaht(analyze(current).total.typ)} / month)` }] : []),
    ...(sc.base.kind === 'snapshot' ? [{ value: 'snapshot', label: `${sc.base.name || 'Saved copy'} (saved with this simulation)` }] : []),
    ...expensePlans.map((p) => ({ value: 'plan:' + p.id, label: `Plan: ${p.name} (${formatBaht(analyze(p.estimate).total.typ)} / month)` })),
  ]
  const baseValue = sc.base.kind === 'plan' ? 'plan:' + sc.base.planId : sc.base.kind
  const n = result.n
  const plain = (v) => formatBaht(Math.abs(v))

  function planData() {
    return { scenario: { ...sc, base: { kind: 'snapshot', estimate: est, name: base.name } }, summary: { difference: result.difference, years: n } }
  }

  return (
    <div className="page">
      <header>
        <h1 className="page-title">Simulation</h1>
        <p className="muted">See how rent increases, inflation and other changes affect your costs over the years.</p>
      </header>
      <div className="tabs" role="tablist" aria-label="Simulation">
        {TABS.map((t) => (
          <button key={t.value} type="button" role="tab" aria-selected={tab === t.value} className={tab === t.value ? 'on' : ''} onClick={() => changeTab(t.value)}>{t.label}</button>
        ))}
      </div>

      {tab === 'scenarios' && (
        <div className="calc-columns">
          <section className="card form-card">
            <div className="form-head"><h2>Choose your scenarios</h2><p className="muted">Turn on what might change, then see the results.</p></div>
            <div className="form-row">
              <SelectField label="Based on" value={baseValue} options={baseOptions}
                onChange={(v) => set({ base: v.startsWith('plan:') ? { kind: 'plan', planId: v.slice(5) } : v === 'snapshot' ? sc.base : { kind: 'current' } })} />
              <SelectField label="Years to simulate" value={String(sc.years)} onChange={(v) => set({ years: v })}
                options={Array.from({ length: MAX_YEARS }, (_, i) => ({ value: String(i + 1), label: `${i + 1} year${i ? 's' : ''}` }))} />
            </div>
            {errors.none && <Note kind="error">{errors.none}</Note>}
            <div className="option-list">
              <Scenario title="Rent increase" desc="Rent goes up at the start of each new contract year." on={sc.rent.on}
                onToggle={(on) => set({ rent: { ...sc.rent, on } })} source="Check your rental contract or ask your landlord how much rent rises each year.">
                <div className="form-row"><NumberField label="Increase per year" value={sc.rent.pct} onChange={(pct) => set({ rent: { ...sc.rent, pct } })} suffix="%" error={errors['rent.pct']} /></div>
              </Scenario>
              <Scenario title="Price inflation" desc="Food, transport, water and electricity get more expensive each year." on={sc.inflation.on}
                onToggle={(on) => set({ inflation: { ...sc.inflation, on } })}
                source="Use Thailand's latest yearly inflation rate (headline CPI), published by the Ministry of Commerce and the Bank of Thailand.">
                <div className="form-row"><NumberField label="Inflation per year" value={sc.inflation.pct} onChange={(pct) => set({ inflation: { ...sc.inflation, pct } })} suffix="%" placeholder="e.g. 2" error={errors['inflation.pct']} /></div>
              </Scenario>
              <Scenario title="Hot-season electricity" desc={`Extra air-conditioning in March–May (${HOT_MONTHS} months each year).`} on={sc.hot.on}
                onToggle={(on) => set({ hot: { ...sc.hot, on } })}
                source="From your bills: units in a hot month minus units in a normal month. Uses your electricity rate and splits the cost by people sharing.">
                {errors['hot.rate'] && <Note kind="error">{errors['hot.rate']}</Note>}
                <div className="form-row">
                  <NumberField label="Extra units per hot month" value={sc.hot.extraUnits} onChange={(extraUnits) => set({ hot: { ...sc.hot, extraUnits } })} suffix="kWh" error={errors['hot.extraUnits']} />
                </div>
                {hotSeasonYearly(est, sc) > 0 && <div className="subtotal"><span>Your extra share per year</span><strong>{formatBaht(hotSeasonYearly(est, sc))}</strong></div>}
              </Scenario>
              <Scenario title="Extra costs" desc="Costs not in the calculator, like moving, a deposit, a gym or a phone plan." on={sc.extra.on}
                onToggle={(on) => set({ extra: { ...sc.extra, on } })}>
                {sc.extra.items.map((it, i) => (
                  <div key={it.id} className="extra-row">
                    <div className="field"><label htmlFor={'xn' + it.id}>Name</label>
                      <div className={'input' + (errors[`extra.${i}.name`] ? ' has-error' : '')}><input id={'xn' + it.id} value={it.name} placeholder="e.g. Moving" maxLength={40} onChange={(e) => setItem(i, { name: e.target.value })} /></div>
                      {errors[`extra.${i}.name`] && <p className="field-error">{errors[`extra.${i}.name`]}</p>}
                    </div>
                    <NumberField label="Amount (THB)" value={it.amount} onChange={(amount) => setItem(i, { amount })} suffix="THB" error={errors[`extra.${i}.amount`]} />
                    <Segmented label="How often" value={it.kind} onChange={(kind) => setItem(i, { kind })} options={[{ value: 'monthly', label: 'Every month' }, { value: 'once', label: 'One time' }]} />
                    {it.kind === 'once' && (
                      <div className="field">
                        <SelectField label="In year" value={String(it.year)} onChange={(year) => setItem(i, { year })}
                          options={Array.from({ length: n }, (_, k) => ({ value: String(k + 1), label: `Year ${k + 1}` }))} />
                        {errors[`extra.${i}.year`] && <p className="field-error">{errors[`extra.${i}.year`]}</p>}
                      </div>
                    )}
                    {sc.extra.items.length > 1 && (
                      <button type="button" className="icon-btn remove-extra" aria-label={`Remove ${it.name || 'this cost'}`}
                        onClick={() => set({ extra: { ...sc.extra, items: sc.extra.items.filter((_, j) => j !== i) } })}><TrashIcon size={18} /></button>
                    )}
                  </div>
                ))}
                <button type="button" className="link-button strong" onClick={() => set({ extra: { ...sc.extra, items: [...sc.extra.items, newExtra()] } })}><PlusIcon size={16} /> Add another cost</button>
              </Scenario>
            </div>
            <div className="wizard-nav"><span className="grow" /><button type="button" className="btn btn-primary" onClick={goResults}>See Results <ArrowRightIcon size={18} /></button></div>
          </section>
          <aside className="calc-side">
            <section className="card">
              <h2>Live preview</h2>
              <p className="muted small">{base.name}: {formatBaht(monthly)} / month · {n} year{n > 1 ? 's' : ''}</p>
              <ul className="summary-list" style={{ marginTop: 10 }}>
                <li><span className="grow">Without changes</span><strong>{formatBaht(result.originalTotal)}</strong></li>
                <li><span className="grow">With scenarios</span><strong className="accent">{valid ? formatBaht(result.simulatedTotal) : '—'}</strong></li>
                <li><span className="grow">Difference</span><strong className={result.difference > 0 ? 'bad' : ''}>{valid ? (result.difference >= 0 ? '+' : '−') + plain(result.difference) : '—'}</strong></li>
              </ul>
            </section>
          </aside>
        </div>
      )}

      {tab !== 'scenarios' && (
        <>
          <section className="results-cards">
            <div className="card stat-card"><div><span className="stat-label">Without changes ({n} yr{n > 1 ? 's' : ''})</span><strong className="stat-value">{formatBaht(result.originalTotal)}</strong><span className="stat-note">{formatBaht(monthly)} / month, every year</span></div></div>
            <div className="card stat-card sim-card"><div><span className="stat-label">With scenarios</span><strong className="stat-value accent">{formatBaht(result.simulatedTotal)}</strong><span className="stat-note">Year {n}: {formatBaht(result.years[n - 1].simulatedTotal / 12)} / month</span></div></div>
            <div className={'card stat-card ' + (result.difference > 0 ? 'extra-card' : 'cheapest')}><div><span className="stat-label">{result.difference >= 0 ? 'Extra you should plan for' : 'You would save'}</span>
              <strong className={'stat-value ' + (result.difference > 0 ? 'bad' : 'good')}>{plain(result.difference)}</strong><span className="stat-note">≈ {plain(result.difference / (n * 12))} more per month on average</span></div></div>
          </section>

          {tab === 'results' ? (
            <section className="card">
              <ChartHead id="sim-years" title="Cost per year"><YearLegend /></ChartHead>
              <YearChart years={result.years} valuesId="sim-years" />
              <div className="year-table" role="table" aria-label="Cost per year">
                <div className="yt-row head" role="row"><span role="columnheader">Year</span><span role="columnheader">Without changes</span><span role="columnheader">With scenarios</span><span role="columnheader">Difference</span></div>
                {result.years.map((y) => (
                  <div key={y.year} className="yt-row" role="row"><span role="cell">Year {y.year}</span><span role="cell" data-label="Without">{formatBaht(y.originalTotal)}</span><span role="cell" data-label="With">{formatBaht(y.simulatedTotal)}</span>
                    <span role="cell" data-label="Difference" className={y.simulatedTotal > y.originalTotal ? 'bad' : ''}>{y.simulatedTotal >= y.originalTotal ? '+' : '−'}{plain(y.simulatedTotal - y.originalTotal)}</span></div>
                ))}
              </div>
            </section>
          ) : (
            <section className="card">
              <h2>By category ({n} year{n > 1 ? 's' : ''} total)</h2>
              <div className="year-table" role="table" aria-label="Cost by category">
                <div className="yt-row head" role="row"><span role="columnheader">Category</span><span role="columnheader">Without changes</span><span role="columnheader">With scenarios</span><span role="columnheader">Difference</span></div>
                {SIM_CATEGORIES.map((c) => {
                  const d = result.simulated[c.key] - result.original[c.key]
                  return (
                    <div key={c.key} className="yt-row" role="row"><span role="cell"><span className="dot" style={{ background: c.color }} /> {c.label}</span>
                      <span role="cell" data-label="Without">{formatBaht(result.original[c.key])}</span><span role="cell" data-label="With">{formatBaht(result.simulated[c.key])}</span>
                      <span role="cell" data-label="Difference" className={d > 0 ? 'bad' : ''}>{d === 0 ? '—' : (d > 0 ? '+' : '−') + plain(d)}</span></div>
                  )
                })}
                <div className="yt-row total" role="row"><span role="cell">Total</span><span role="cell" data-label="Without">{formatBaht(result.originalTotal)}</span><span role="cell" data-label="With">{formatBaht(result.simulatedTotal)}</span>
                  <span role="cell" data-label="Difference" className={result.difference > 0 ? 'bad' : ''}>{result.difference >= 0 ? '+' : '−'}{plain(result.difference)}</span></div>
              </div>
            </section>
          )}

          {saved && <Note kind="ok">{saved.updated ? 'Updated' : 'Saved'} “{saved.name}”. You will find it in Saved Plans.</Note>}
          <div className="results-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setTab('scenarios')}><ArrowLeftIcon size={18} /> Edit scenarios</button>
            <span className="grow" />
            {startNew.button}
            {active ? (
              <>
                <button type="button" className="btn btn-ghost" onClick={() => setSaving(true)}><SaveIcon size={18} /> Save as new plan</button>
                <button type="button" className="btn btn-primary" onClick={() => { const p = updatePlan(active.id, { estimate: planData() }); setActive(p); setSaved({ ...p, updated: true }) }}>
                  <SaveIcon size={18} /> Update “{active.name.length > 24 ? active.name.slice(0, 22) + '…' : active.name}”</button>
              </>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => setSaving(true)}><SaveIcon size={18} /> Save as Plan</button>
            )}
          </div>
        </>
      )}
      <SavePlanDialog open={saving} defaultName={`${n}-year simulation`} onClose={closeDialog}
        onSave={({ name, note }) => { const p = savePlan({ name, note, type: 'simulation', estimate: planData() }); setActivePlan(p.id, 'simulation'); setActive(p); setSaved(p); setSaving(false); startNew.afterSave() }} />
      {startNew.dialog}
    </div>
  )
}
