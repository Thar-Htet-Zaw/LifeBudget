import { useCallback, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ComparisonSteps from './comparison/ComparisonSteps.jsx'
import SavePlanDialog from '../components/SavePlanDialog.jsx'
import { Segmented, Note } from '../components/forms.jsx'
import { rankPlaces, validatePlace, letterFor, emptyPlace } from '../lib/compare.js'
import { loadComparison, saveComparison, savePlan, getActivePlan, getPlan, updatePlan, setActivePlan, clearActivePlan } from '../lib/storage.js'
import { useStartNew } from '../components/StartNew.jsx'
import { myEstimates } from '../lib/estimates.js'
import { formatBaht, formatShort } from '../lib/format.js'
import { TrophyIcon, ArrowLeftIcon, PlusIcon, SaveIcon } from '../components/icons.jsx'
import { ChartHead } from '../components/ShowValuesToggle.jsx'
import { useShowValues, useIsPhone, valueLabel } from '../lib/chartValues.js'

const BASES = [
  { value: 'typ', label: 'Typical', word: 'typical' },
  { value: 'min', label: 'Best case', word: 'best-case' },
  { value: 'max', label: 'Worst case', word: 'worst-case' },
]
const PERIODS = [
  { value: '1', label: '1 Month', unit: '/ month' },
  { value: '12', label: '1 Year', unit: '/ year' },
  { value: '48', label: '4 Years', unit: '/ 4 years' },
]
const COLS = ['Rent share', 'Water & Elec.', 'Food', 'Transport']
const PART_KEYS = ['rent', 'utilities', 'food', 'transport']

export default function ComparisonResults() {
  const navigate = useNavigate()
  const [{ places }] = useState(loadComparison)
  const [basis, setBasis] = useState('typ')
  const [months, setMonths] = useState('1')
  const [saving, setSaving] = useState(false)
  const [showValues] = useShowValues('cmp-range')
  const phone = useIsPhone()
  const [saved, setSaved] = useState(null)
  const [active, setActive] = useState(() => { const a = getActivePlan(); return a?.type === 'comparison' ? getPlan(a.id) : null })
  const estimates = myEstimates()
  const startNew = useStartNew({
    what: 'comparison', active, current: { places, estimates },
    openSave: () => setSaving(true),
    update: () => updatePlan(active.id, { estimate: { places, estimates } }),
    reset: () => {
      const first = emptyPlace(estimates.food !== null)
      saveComparison({ places: [first], editingId: first.id })
      clearActivePlan()
      navigate('/comparison')
    },
  })
  const { cancelSave } = startNew
  const close = useCallback(() => { setSaving(false); cancelSave() }, [cancelSave])

  const ready = places.length >= 2 && places.every((p) => Object.keys(validatePlace(p, estimates)).length === 0)
  if (!ready) {
    return (
      <div className="page">
        <h1 className="page-title">Comparison</h1>
        <div className="card empty-card">
          <p className="empty-title">Add at least two complete accommodations first</p>
          <p className="muted">Then come back here to see which one is cheapest.</p>
          <Link to="/comparison" className="btn btn-primary">Go to Add accommodations</Link>
        </div>
      </div>
    )
  }

  const m = Number(months)
  const unit = PERIODS.find((p) => p.value === months).unit
  const b = BASES.find((x) => x.value === basis)
  const ranked = rankPlaces(places, estimates, basis)
  const best = ranked[0], worst = ranked[ranked.length - 1]
  const saving$ = worst.cost.total[basis] - best.cost.total[basis]
  // Round the chart's top to a tidy step (1, 2, 2.5 or 5 × 10ⁿ) so the axis reads cleanly.
  const highest = Math.max(...ranked.map((r) => r.cost.total.max)) || 1
  const power = Math.pow(10, Math.floor(Math.log10(highest / 4)))
  const step = [1, 2, 2.5, 5, 10].map((x) => x * power).find((x) => x * 4 >= highest)
  const chartMax = step * 4
  const ticks = [0, 1, 2, 3, 4].map((i) => i * step)

  function addAnother() {
    const c = loadComparison()
    const p = emptyPlace(estimates.food !== null)
    saveComparison({ places: [...c.places, p], editingId: p.id })
    navigate('/comparison')
  }

  return (
    <div className="page">
      <header>
        <h1 className="page-title">Comparison</h1>
        <p className="muted">Compare as many accommodations as you like and find the cheapest fit.</p>
      </header>
      <ComparisonSteps current={1} canCompare onSelect={(i) => i === 0 && navigate('/comparison')} />

      <section className="results-cards">
        <div className="card stat-card cheapest">
          <span className="icon-circle tone-white"><TrophyIcon size={22} /></span>
          <div>
            <span className="stat-label">Cheapest option ({b.word})</span>
            <strong className="stat-value good">{letterFor(best.index)} · {best.place.name}</strong>
            <span className="stat-note">≈ {formatBaht(best.cost.total[basis])} / month (your share)</span>
          </div>
        </div>
        <div className="card stat-card">
          <div>
            <span className="stat-label">Saves vs most expensive ({letterFor(worst.index)})</span>
            <strong className="stat-value">{formatBaht(saving$)} / month</strong>
            <span className="stat-note">{formatBaht(saving$ * 12)} per year</span>
          </div>
        </div>
        <div className="card stat-card">
          <div>
            <span className="stat-label">Accommodations compared</span>
            <strong className="stat-value">{places.length}</strong>
            <span className="stat-note">Ranked by {b.word} monthly cost</span>
          </div>
        </div>
      </section>

      <section className="card ranking">
        <div className="ranking-head">
          <h2>Ranking</h2>
          <div className="ranking-controls">
            <Segmented label="Rank by" options={BASES} value={basis} onChange={setBasis} />
            <Segmented label="Show costs for" options={PERIODS} value={months} onChange={setMonths} />
          </div>
        </div>
        <div className="rank-table" role="table" aria-label="Accommodation ranking">
          <div className="rank-row header" role="row">
            <span role="columnheader">Accommodation</span>
            {COLS.map((c) => <span key={c} role="columnheader" className="num">{c}</span>)}
            <span role="columnheader" className="num">Total {unit}</span>
          </div>
          {ranked.map((r, pos) => (
            <div key={r.place.id} role="row" className={'rank-row' + (pos === 0 ? ' best' : '')}>
              <span role="cell" className="rank-name">
                <span className="rank-pos">#{pos + 1}</span>
                <span className="letter sm" data-i={r.index % 6}>{letterFor(r.index)}</span>
                <span><strong>{r.place.name}</strong><span className="muted small">{r.cost.people} {r.cost.people > 1 ? 'people' : 'person'}</span></span>
              </span>
              {PART_KEYS.map((k, j) => (
                <span key={k} role="cell" className="num part" data-label={COLS[j]}>{formatBaht(r.cost.parts[k][basis] * m)}</span>
              ))}
              <span role="cell" className="num total">
                <strong>{formatBaht(r.cost.total[basis] * m)}<span className="unit-mobile"> {unit}</span></strong>
                <span className="muted small">{formatBaht(r.cost.total.min * m)} – {formatBaht(r.cost.total.max * m).slice(1)}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <ChartHead id="cmp-range" title="Monthly cost range (best – worst case)" />
        <div className="range-chart">
          {ranked.map((r) => {
            const pct = (v) => (v / chartMax) * 100 + '%'
            return (
              <div key={r.place.id} className="range-row">
                <span className="range-label">{letterFor(r.index)} · {r.place.name}</span>
                <span className="range-track">
                  <span className="range-bar" data-i={r.index % 6} style={{ left: pct(r.cost.total.min), width: `calc(${pct(r.cost.total.max - r.cost.total.min)} + 8px)` }} />
                  <span className="range-dot" style={{ left: pct(r.cost.total[basis]) }} title={`${b.label}: ${formatBaht(r.cost.total[basis])}`} />
                  {showValues && (
                    <span className={'range-ends' + (r.cost.total.min / chartMax > 0.55 ? ' end' : '')}
                      style={r.cost.total.min / chartMax > 0.55 ? { right: `calc(100% - ${pct(r.cost.total.max)} - 8px)` } : { left: pct(r.cost.total.min) }}>
                      {valueLabel(r.cost.total.min, phone)} – {valueLabel(r.cost.total.max, phone)}
                    </span>
                  )}
                </span>
                <span className="range-value">{formatBaht(r.cost.total[basis])}</span>
              </div>
            )
          })}
          <div className="range-axis" aria-hidden="true">{ticks.map((t) => <span key={t}>฿{formatShort(t)}</span>)}</div>
        </div>
        <p className="stat-note">Bar = best to worst case. Dot = {b.word} cost. Your share per month.</p>
      </section>

      {saved && <Note kind="ok">{saved.updated ? 'Updated' : 'Saved'} “{saved.name}”. You will find it in Saved Plans.</Note>}

      <div className="results-actions">
        <Link to="/comparison" className="btn btn-ghost"><ArrowLeftIcon size={18} /> Edit accommodations</Link>
        <span className="grow" />
        <button type="button" className="btn btn-ghost" onClick={addAnother}><PlusIcon size={18} /> Add another</button>
        {startNew.button}
        {active ? (
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setSaving(true)}><SaveIcon size={18} /> Save as new plan</button>
            <button type="button" className="btn btn-primary" onClick={() => { const p = updatePlan(active.id, { estimate: { places, estimates } }); setActive(p); setSaved({ ...p, updated: true }) }}>
              <SaveIcon size={18} /> Update “{active.name.length > 24 ? active.name.slice(0, 22) + '…' : active.name}”
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-primary" onClick={() => setSaving(true)}><SaveIcon size={18} /> Save as Plan</button>
        )}
      </div>

      <SavePlanDialog open={saving} defaultName={`Comparison: ${ranked.map((r) => r.place.name).slice(0, 2).join(' vs ')}${ranked.length > 2 ? ' +' + (ranked.length - 2) : ''}`.slice(0, 60)}
        onClose={close} onSave={({ name, note }) => { const p = savePlan({ name, note, type: 'comparison', estimate: { places, estimates } }); setActivePlan(p.id, 'comparison'); setActive(p); setSaved(p); setSaving(false); startNew.afterSave() }} />
      {startNew.dialog}
    </div>
  )
}
