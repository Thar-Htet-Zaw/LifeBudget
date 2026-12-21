import { useState } from 'react'
import { NumberField, Segmented, Row, Note } from '../../components/forms.jsx'
import { CheckIcon, DropIcon, ZapIcon, UsersIcon, CalculatorIcon } from '../../components/icons.jsx'
import NameAutocomplete from './NameAutocomplete.jsx'
import SuggestionCard from '../../components/SuggestionCard.jsx'
import { applyCommunity, placeFromEstimate, validatePlace, roomUtilities, placeCost, letterFor } from '../../lib/compare.js'
import { loadEstimate } from '../../lib/storage.js'
import { num } from '../../lib/calc.js'
import { formatBaht } from '../../lib/format.js'

const MODES = [
  { value: 'estimate', label: 'Use my estimate' },
  { value: 'custom', label: 'Custom range' },
]

// Food or transport: three ways to fill it in.
function CostChoice({ title, note, data, estimate, onChange, errors, prefix }) {
  return (
    <div className="sub-section">
      <div className="section-head"><h4>{title}</h4><span className="muted small">{note}</span></div>
      <Segmented options={MODES} value={data.mode} onChange={(mode) => onChange({ ...data, mode })} />
      {data.mode === 'estimate' && (
        Number.isFinite(estimate)
          ? <div className="estimate-box"><span className="icon-circle tone-blue sm"><CalculatorIcon size={16} /></span>
              <span className="grow"><span className="muted small">From your Expense Calculator</span></span><strong>{formatBaht(estimate)}</strong></div>
          : <Note kind="error">{errors[prefix + '.mode'] || 'Finish the Expense Calculator first, or choose another option.'}</Note>
      )}
      {data.mode === 'custom' && (
        <Row>
          <NumberField label="Minimum per month (THB)" value={data.min} onChange={(v) => onChange({ ...data, min: v })} suffix="THB" error={errors[prefix + '.min']} />
          <NumberField label="Maximum per month (THB)" value={data.max} onChange={(v) => onChange({ ...data, max: v })} suffix="THB" error={errors[prefix + '.max']} />
        </Row>
      )}
    </div>
  )
}

// "฿1,200" or "฿1,000 – 1,400"
const money = (r) => (Math.round(r.min) === Math.round(r.max) ? formatBaht(r.min) : `${formatBaht(r.min)} – ${formatBaht(r.max).slice(1)}`)

function Utility({ icon, title, unit, data, onChange, errors, prefix, range }) {
  return (
    <div className="sub-section">
      <h4>{icon} {title}</h4>
      <Row>
        <NumberField label={`Rate (THB per unit / ${unit})`} value={data.rate} onChange={(v) => onChange({ ...data, rate: v })} suffix={'฿/' + unit} error={errors[prefix + '.rate']} />
        {range ? (
          <>
            <NumberField label="Usage per month – min" value={data.usageMin ?? ''} onChange={(v) => onChange({ ...data, usageMin: v })} suffix={unit} error={errors[prefix + '.usageMin']} />
            <NumberField label="Usage per month – max" value={data.usageMax ?? ''} onChange={(v) => onChange({ ...data, usageMax: v })} suffix={unit} error={errors[prefix + '.usageMax']} />
          </>
        ) : (
          <NumberField label="Usage per month" value={data.usage ?? ''} onChange={(v) => onChange({ ...data, usage: v })} suffix={unit} error={errors[prefix + '.usage']} />
        )}
      </Row>
    </div>
  )
}

export default function PlaceEditor({ place, index, estimates, onChange, onDone, onRemove, canRemove }) {
  const [showErrors, setShowErrors] = useState(false)
  const allErrors = validatePlace(place, estimates)
  const errors = showErrors ? allErrors : {}
  const set = (patch) => onChange({ ...place, ...patch })
  const n = Math.max(1, Math.floor(num(place.people)) || 1)
  const room = roomUtilities(place)
  const share = placeCost(place, estimates).parts.utilities
  const hasEstimate = Number.isFinite(estimates.food) && Number.isFinite(estimates.transport)

  function done() {
    if (Object.keys(allErrors).length) { setShowErrors(true); return }
    onDone()
  }

  return (
    <section className="card place-editor" aria-label={`Accommodation ${letterFor(index)}`}>
      <div className="place-head">
        <span className="letter" data-i={index % 6}>{letterFor(index)}</span>
        <h2>Accommodation {letterFor(index)}</h2>
        <span className="grow" />
        {canRemove && <button type="button" className="link-button danger" onClick={onRemove}>Remove</button>}
      </div>

      <NameAutocomplete value={place.name} error={errors.name}
        onChange={(name) => set({ name, suggestion: null, autofilledFrom: null, autofilledSample: false, autofillBase: null })}
        onPick={(entry) => set({ name: entry.name, suggestion: entry, autofilledFrom: null, autofilledSample: false, autofillBase: null })} />
      {place.suggestion && (
        <SuggestionCard entry={place.suggestion} onFill={() => onChange(applyCommunity(place, place.suggestion))}
          onDismiss={() => set({ suggestion: null })} />
      )}
      {place.autofilledFrom && (
        <Note kind="ok">{place.autofilledSample ? 'Autofilled rent and rates from example data (not real entries yet). ' : `Autofilled rent and rates from ${place.autofilledFrom} ${place.autofilledFrom === 1 ? 'student’s entry' : 'students’ entries'}. `}Add your own water and electricity usage, and change anything that’s different.</Note>
      )}
      <Segmented label="Rent type" value={place.rentType === 'single' ? 'single' : 'range'} onChange={(rentType) => set({ rentType })}
        options={[{ value: 'single', label: 'Single Value' }, { value: 'range', label: 'Min - Max Range' }]} />
      <Row>
        {place.rentType === 'single' ? (
          <NumberField label="Monthly rent (THB)" value={place.rent} onChange={(rent) => set({ rent })} suffix="THB" hint="Full room price before sharing" error={errors.rent} />
        ) : (
          <>
            <NumberField label="Monthly rent – minimum (THB)" value={place.rentMin} onChange={(rentMin) => set({ rentMin })} suffix="THB" error={errors.rentMin} />
            <NumberField label="Monthly rent – maximum (THB)" value={place.rentMax} onChange={(rentMax) => set({ rentMax })} suffix="THB" error={errors.rentMax} />
          </>
        )}
        <NumberField label="Number of people sharing" value={place.people} onChange={(people) => set({ people })} integer suffix={n > 1 ? 'people' : 'person'} error={errors.people} />
      </Row>

      <hr className="divider" />
      <CostChoice title="Food per month" note="Not split · your own cost" data={place.food} estimate={estimates.food}
        onChange={(food) => set({ food })} errors={errors} prefix="food" />
      <CostChoice title="Transportation per month" note="Depends on distance" data={place.transport} estimate={estimates.transport}
        onChange={(transport) => set({ transport })} errors={errors} prefix="transport" />

      <hr className="divider" />
      <div className="section-head">
        <div><h3>Water &amp; Electricity</h3><p className="muted small">Optional. Leave blank if bills are included in rent.</p></div>
        <span className="badge"><UsersIcon size={15} /> Split by {n}</span>
      </div>
      <Segmented label="Monthly usage" value={place.usageType === 'single' ? 'single' : 'range'} onChange={(usageType) => set({ usageType })}
        options={[{ value: 'single', label: 'Single Value' }, { value: 'range', label: 'Min - Max Range' }]} />
      <Utility icon={<DropIcon size={17} />} title="Water" unit="m³" data={place.water} onChange={(water) => set({ water })} errors={errors} prefix="water" range={place.usageType !== 'single'} />
      <Utility icon={<ZapIcon size={17} />} title="Electricity" unit="kWh" data={place.elec} onChange={(elec) => set({ elec })} errors={errors} prefix="elec" range={place.usageType !== 'single'} />
      {room.max > 0 && (
        <div className="util-summary">
          <div><span className="muted small">Room total</span><strong>{money(room)} / month</strong></div>
          <div className="right"><span className="muted small">Your share (÷ {n})</span><strong className="accent">{money(share)} / month</strong></div>
        </div>
      )}

      <label className="checkbox">
        <input type="checkbox" checked={place.share} onChange={(e) => set({ share: e.target.checked })} />
        <span>Share this place anonymously to help other students <span className="muted small">(only the numbers, never who entered them)</span></span>
      </label>

      <div className="wizard-nav">
        <button type="button" className="btn btn-ghost" disabled={!hasEstimate}
          title={hasEstimate ? undefined : 'Finish the Expense Calculator first'}
          onClick={() => onChange(placeFromEstimate(place, loadEstimate()))}>
          Fill from my estimate
        </button>
        <span className="grow" />
        <button type="button" className="btn btn-primary" onClick={done}><CheckIcon size={18} /> Done</button>
      </div>
    </section>
  )
}
