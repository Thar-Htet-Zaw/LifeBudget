import { useState } from 'react'
import { NumberField, TextField, Segmented, Row, Note } from '../../components/forms.jsx'
import { CheckIcon, DropIcon, ZapIcon, UsersIcon, CalculatorIcon } from '../../components/icons.jsx'
import NameAutocomplete from './NameAutocomplete.jsx'
import { FOOD_PRESETS, TRANSPORT_PRESETS, applyCommunity, validatePlace, roomUtilities, placeCost, letterFor } from '../../lib/compare.js'
import { num } from '../../lib/calc.js'
import { formatBaht } from '../../lib/format.js'

const MODES = [
  { value: 'estimate', label: 'Use my estimate' },
  { value: 'quick', label: 'Quick pick' },
  { value: 'custom', label: 'Custom range' },
]

// Food or transport: three ways to fill it in.
function CostChoice({ title, note, data, presets, estimate, onChange, errors, prefix }) {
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
      {data.mode === 'quick' && (
        <>
          <div className="chips" role="radiogroup" aria-label={title}>
            {presets.map((p) => (
              <button type="button" key={p.key} role="radio" aria-checked={data.preset === p.key}
                className={'chip' + (data.preset === p.key ? ' on' : '')} onClick={() => onChange({ ...data, preset: p.key })}>
                <strong>{p.label}</strong><span>{formatBaht(p.min)} – {formatBaht(p.max).slice(1)}</span>
              </button>
            ))}
          </div>
          <p className="field-hint">Typical monthly ranges for students (sample values for now). Pick one, or switch to Custom range.</p>
        </>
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

function Utility({ icon, title, unit, data, onChange, errors, prefix }) {
  return (
    <div className="sub-section">
      <h4>{icon} {title}</h4>
      <Row>
        <NumberField label="Rate (THB / unit)" value={data.rate} onChange={(v) => onChange({ ...data, rate: v })} suffix={'฿/' + unit} error={errors[prefix + '.rate']} />
        <NumberField label="Usage – min (units)" value={data.usageMin} onChange={(v) => onChange({ ...data, usageMin: v })} suffix={unit} error={errors[prefix + '.usageMin']} />
        <NumberField label="Usage – max (units)" value={data.usageMax} onChange={(v) => onChange({ ...data, usageMax: v })} suffix={unit} error={errors[prefix + '.usageMax']} />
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
        onChange={(name) => set({ name, autofilledFrom: null })}
        onPick={(entry) => onChange(applyCommunity(place, entry))} />
      {place.autofilledFrom && (
        <Note kind="ok">Autofilled from {place.autofilledFrom} users’ entries (typical values). You can change any field.</Note>
      )}
      <Row>
        <TextField label="Location" value={place.location} placeholder="e.g. Near campus, 3 km" onChange={(location) => set({ location })} />
        <NumberField label="Number of people sharing" value={place.people} onChange={(people) => set({ people })} integer suffix={n > 1 ? 'people' : 'person'} error={errors.people} />
      </Row>
      <Row>
        <NumberField label="Monthly rent – minimum (THB)" value={place.rentMin} onChange={(rentMin) => set({ rentMin })} suffix="THB" error={errors.rentMin} />
        <NumberField label="Monthly rent – maximum (THB)" value={place.rentMax} onChange={(rentMax) => set({ rentMax })} suffix="THB" hint="Same as minimum if the rent is fixed" error={errors.rentMax} />
      </Row>

      <hr className="divider" />
      <CostChoice title="Food per month" note="Not split · your own cost" data={place.food} presets={FOOD_PRESETS} estimate={estimates.food}
        onChange={(food) => set({ food })} errors={errors} prefix="food" />
      <CostChoice title="Transportation per month" note="Depends on distance" data={place.transport} presets={TRANSPORT_PRESETS} estimate={estimates.transport}
        onChange={(transport) => set({ transport })} errors={errors} prefix="transport" />

      <hr className="divider" />
      <div className="section-head">
        <div><h3>Water &amp; Electricity</h3><p className="muted small">Optional. Leave blank if bills are included in rent.</p></div>
        <span className="badge"><UsersIcon size={15} /> Split by {n}</span>
      </div>
      <Utility icon={<ZapIcon size={17} />} title="Electricity" unit="kWh" data={place.elec} onChange={(elec) => set({ elec })} errors={errors} prefix="elec" />
      <Utility icon={<DropIcon size={17} />} title="Water" unit="m³" data={place.water} onChange={(water) => set({ water })} errors={errors} prefix="water" />
      {room.max > 0 && (
        <div className="util-summary">
          <div><span className="muted small">Room total</span><strong>{formatBaht(room.min)} – {formatBaht(room.max).slice(1)}</strong></div>
          <div className="right"><span className="muted small">Your share (÷ {n})</span><strong className="accent">{formatBaht(share.min)} – {formatBaht(share.max).slice(1)} / month</strong></div>
        </div>
      )}

      <label className="checkbox">
        <input type="checkbox" checked={place.share} onChange={(e) => set({ share: e.target.checked })} />
        <span>Share this place anonymously to help other students <span className="muted small">(only the numbers, never who entered them)</span></span>
      </label>

      <div className="wizard-nav">
        <button type="button" className="btn btn-ghost" disabled={!hasEstimate}
          title={hasEstimate ? undefined : 'Finish the Expense Calculator first'}
          onClick={() => set({ food: { ...place.food, mode: 'estimate' }, transport: { ...place.transport, mode: 'estimate' } })}>
          Fill from my estimate
        </button>
        <span className="grow" />
        <button type="button" className="btn btn-primary" onClick={done}><CheckIcon size={18} /> Done</button>
      </div>
    </section>
  )
}
