import { NumberField, Segmented, Row, Note } from '../../components/forms.jsx'
import NameAutocomplete from '../comparison/NameAutocomplete.jsx'
import SuggestionCard from '../../components/SuggestionCard.jsx'
import { applyCommunityToAccommodation } from '../../lib/compare.js'
import { useAuth } from '../../auth/AuthProvider.jsx'
import { DropIcon, ZapIcon, UsersIcon } from '../../components/icons.jsx'
import { utilities, peopleCount } from '../../lib/calc.js'
import { formatBaht } from '../../lib/format.js'

export default function AccommodationStep({ data, set, patch, errors }) {
  const { user } = useAuth()
  const util = utilities(data)
  const people = peopleCount(data)
  const hasUtil = util.room > 0
  const n = data.autofilledFrom

  return (
    <>
      <NameAutocomplete label="Accommodation name (optional)" value={data.name || ''}
        hint="Type to see places other students entered. Leave blank if you haven’t chosen one yet."
        onChange={(name) => patch({ name, suggestion: null, autofilledFrom: null, autofilledSample: false, autofillBase: null })}
        onPick={(entry) => patch({ name: entry.name, suggestion: entry, autofilledFrom: null, autofilledSample: false, autofillBase: null })} />
      {data.suggestion && (
        <SuggestionCard entry={data.suggestion} onFill={() => patch(applyCommunityToAccommodation(data, data.suggestion))}
          onDismiss={() => patch({ suggestion: null })} />
      )}
      {n && (
        <Note kind="ok">{data.autofilledSample ? 'Filled rent and rates from example data (not real entries yet). ' : `Filled rent and rates from ${n} ${n === 1 ? 'student’s entry' : 'students’ entries'}. `}Add your own water and electricity usage, and change anything that’s different.</Note>
      )}
      {user && (data.name || '').trim() && (
        <label className="checkbox">
          <input type="checkbox" checked={data.share !== false} onChange={(e) => set('share', e.target.checked)} />
          <span>Share this place anonymously when I save this plan <span className="muted small">(only the numbers, never who entered them)</span></span>
        </label>
      )}

      <Segmented label="Rent Type" value={data.rentType} onChange={(v) => set('rentType', v)}
        options={[{ value: 'single', label: 'Single Value' }, { value: 'range', label: 'Min - Max Range' }]} />
      <Row>
        {data.rentType === 'range' ? (
          <>
            <NumberField label="Minimum rent (THB)" value={data.rentMin} onChange={(v) => set('rentMin', v)} suffix="THB" error={errors.rentMin} />
            <NumberField label="Maximum rent (THB)" value={data.rentMax} onChange={(v) => set('rentMax', v)} suffix="THB" error={errors.rentMax} />
          </>
        ) : (
          <NumberField label="Monthly Rent (THB)" value={data.rent} onChange={(v) => set('rent', v)} suffix="THB"
            hint="Full room price before sharing" error={errors.rent} placeholder="e.g. 6,000" />
        )}
        <NumberField label="Number of People Sharing" value={data.people} onChange={(v) => set('people', v)}
          suffix={people > 1 ? 'people' : 'person'} integer error={errors.people} />
      </Row>
      {data.rentType === 'range' && (
        <Note>Your results will show a best, typical and worst case based on this range.</Note>
      )}

      <hr className="divider" />
      <div className="section-head">
        <div>
          <h3>Water &amp; Electricity</h3>
          <p className="muted small">Bills are split between the people sharing the room. Leave blank if they are included in rent.</p>
        </div>
        <span className="badge"><UsersIcon size={15} /> Split by {people}</span>
      </div>

      <div className="sub-section">
        <h4><DropIcon size={17} /> Water</h4>
        <Row>
          <NumberField label="Rate (THB per unit / m³)" value={data.waterRate} onChange={(v) => set('waterRate', v)} suffix="฿/m³" error={errors.waterRate} />
          <NumberField label="Usage per month" value={data.waterUsage} onChange={(v) => set('waterUsage', v)} suffix="m³" error={errors.waterUsage} />
        </Row>
      </div>
      <div className="sub-section">
        <h4><ZapIcon size={17} /> Electricity</h4>
        <Row>
          <NumberField label="Rate (THB per unit / kWh)" value={data.elecRate} onChange={(v) => set('elecRate', v)} suffix="฿/kWh" error={errors.elecRate} />
          <NumberField label="Usage per month" value={data.elecUsage} onChange={(v) => set('elecUsage', v)} suffix="kWh" error={errors.elecUsage} />
        </Row>
      </div>
      {hasUtil && (
        <div className="util-summary">
          <div><span className="muted small">Room total</span><strong>{formatBaht(util.room)} / month</strong></div>
          <div className="right"><span className="muted small">Your share (÷ {people})</span><strong className="accent">{formatBaht(util.share)} / month</strong></div>
        </div>
      )}

      <hr className="divider" />
      <h3>Additional Information <span className="muted small">(optional)</span></h3>
      <Row>
        <Segmented label="Fixed contract?" value={data.fixedContract} onChange={(v) => set('fixedContract', v)}
          options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]} />
        {data.fixedContract === 'yes' && (
          <NumberField label="Contract Duration" value={data.contractMonths} onChange={(v) => set('contractMonths', v)} suffix="months" integer />
        )}
      </Row>
    </>
  )
}
