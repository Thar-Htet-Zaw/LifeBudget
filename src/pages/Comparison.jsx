import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PlaceEditor from './comparison/PlaceEditor.jsx'
import ComparisonSteps from './comparison/ComparisonSteps.jsx'
import { emptyPlace, placeCost, validatePlace, letterFor, shouldShare, rentRange } from '../lib/compare.js'
import { loadComparison, saveComparison } from '../lib/storage.js'
import { myEstimates } from '../lib/estimates.js'
import { shareCommunityPlace } from '../lib/cloud.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import { formatBaht } from '../lib/format.js'
import { PlusIcon, EditIcon, TrashIcon, ArrowRightIcon, DatabaseIcon } from '../components/icons.jsx'

function startState(hasEstimate) {
  const saved = loadComparison()
  if (saved.places.length) return saved
  const first = emptyPlace(hasEstimate)
  return { places: [first], editingId: first.id }
}

// "฿6,000" or "฿5,000 – 7,000"
function rentText(p) {
  const [lo, hi] = rentRange(p).map((v) => Number(String(v).replace(/,/g, '')))
  return lo === hi ? formatBaht(lo) : `${formatBaht(lo)} – ${formatBaht(hi).slice(1)}`
}

export default function Comparison() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const estimates = myEstimates()
  const hasEstimate = estimates.food !== null
  const [state, setState] = useState(() => startState(hasEstimate))
  const [confirmRemove, setConfirmRemove] = useState(null)
  useEffect(() => saveComparison(state), [state])

  const { places, editingId } = state
  const validCount = places.filter((p) => Object.keys(validatePlace(p, estimates)).length === 0).length
  const allValid = validCount === places.length
  const canCompare = places.length >= 2 && allValid

  const update = (place) => setState((s) => ({ ...s, places: s.places.map((p) => (p.id === place.id ? place : p)) }))
  const edit = (id) => setState((s) => ({ ...s, editingId: id }))
  function add() {
    const p = emptyPlace(hasEstimate)
    setState((s) => ({ places: [...s.places, p], editingId: p.id }))
  }
  function remove(id) {
    setState((s) => {
      const places = s.places.filter((p) => p.id !== id)
      if (places.length === 0) { const p = emptyPlace(hasEstimate); return { places: [p], editingId: p.id } }
      return { places, editingId: s.editingId === id ? null : s.editingId }
    })
    setConfirmRemove(null)
  }

  return (
    <div className="page">
      <header>
        <h1 className="page-title">Comparison</h1>
        <p className="muted">Compare as many accommodations as you like and find the cheapest fit.</p>
      </header>
      <ComparisonSteps current={0} canCompare={canCompare} onSelect={(i) => i === 1 && navigate('/comparison/results')} />

      <div className="calc-columns">
        <div className="place-list">
          {places.map((p, i) => {
            if (p.id === editingId) {
              return (
                <PlaceEditor key={p.id} place={p} index={i} estimates={estimates} onChange={update}
                  onDone={() => {
                    // Share anonymously when logged in and the place holds the user's own numbers.
                    if (user && shouldShare(p)) shareCommunityPlace(p).catch(() => {})
                    edit(null)
                  }} onRemove={() => setConfirmRemove(p.id)} canRemove={places.length > 1 || p.name !== ''} />
              )
            }
            const errors = validatePlace(p, estimates)
            const ok = Object.keys(errors).length === 0
            const c = placeCost(p, estimates)
            return (
              <div key={p.id} className={'card place-card' + (ok ? '' : ' incomplete')}>
                <span className="letter" data-i={i % 6}>{letterFor(i)}</span>
                <div className="grow">
                  <strong>{p.name || 'Unnamed accommodation'}</strong>
                  <span className="muted small">
                    {ok
                      ? `Rent ${rentText(p)} · ${c.people} ${c.people > 1 ? 'people' : 'person'} sharing`
                      : 'Some details are missing. Edit to finish.'}
                  </span>
                </div>
                {ok && <div className="place-total"><strong>≈ {formatBaht(c.total.typ)}</strong><span className="muted small">your share / month</span></div>}
                <button type="button" className="icon-btn" aria-label={`Edit ${p.name || 'accommodation ' + letterFor(i)}`} onClick={() => edit(p.id)}><EditIcon size={18} /></button>
                <button type="button" className="icon-btn" aria-label={`Remove ${p.name || 'accommodation ' + letterFor(i)}`} onClick={() => setConfirmRemove(p.id)}><TrashIcon size={18} /></button>
              </div>
            )
          })}

          <button type="button" className="add-place" onClick={add}><PlusIcon size={18} /> Add another accommodation</button>

          <div className="card compare-bar">
            <div className="grow">
              <strong>{places.length} accommodation{places.length === 1 ? '' : 's'} added</strong>
              <span className="muted small">
                {places.length < 2 ? 'Add at least 2 to compare. There is no upper limit.'
                  : !allValid ? `Finish the details for ${places.length - validCount} more before comparing.`
                  : 'Ready to compare.'}
              </span>
            </div>
            <button type="button" className="btn btn-primary" disabled={!canCompare} onClick={() => { edit(null); navigate('/comparison/results') }}>
              Compare {places.length >= 2 ? places.length + ' ' : ''}accommodations <ArrowRightIcon size={18} />
            </button>
          </div>
        </div>

        <aside className="calc-side">
          <section className="card">
            <h2><DatabaseIcon size={18} /> How autofill works</h2>
            <p className="tip">Type a name and LifeBudget suggests places other students entered. Pick one to see the range they entered, then choose AutoFill to fill in the rent and water/electricity rates (you add your own usage), or Dismiss to type everything yourself.</p>
            <p className="muted small" style={{ marginTop: 8 }}>When you’re logged in, the places you enter are shared as anonymous numbers, never with your name. Suggestions use real entries once a place has them, and example data until then.</p>
          </section>
          <section className="card">
            <h2>Your estimate</h2>
            <p className="muted small">Used by “Use my estimate”</p>
            {estimates.food !== null ? (
              <ul className="summary-list" style={{ marginTop: 10 }}>
                <li><span className="grow">Food</span><strong>{formatBaht(estimates.food)}</strong></li>
                <li><span className="grow">Transportation</span><strong>{formatBaht(estimates.transport)}</strong></li>
                <li><span className="grow">People sharing</span><strong>{estimates.people}</strong></li>
              </ul>
            ) : <p className="tip" style={{ marginTop: 10 }}>Finish the Expense Calculator to use your own food and transport costs here.</p>}
          </section>
        </aside>
      </div>

      {confirmRemove && (
        <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && setConfirmRemove(null)}>
          <div className="modal card" role="alertdialog" aria-modal="true" aria-labelledby="rm-title">
            <h2 id="rm-title">Remove this accommodation?</h2>
            <p className="muted">{places.find((p) => p.id === confirmRemove)?.name || 'This accommodation'} will be removed from the comparison.</p>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmRemove(null)} autoFocus>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={() => remove(confirmRemove)}>Remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
