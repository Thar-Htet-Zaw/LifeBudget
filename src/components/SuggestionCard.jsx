import { formatBaht } from '../lib/format.js'
import { DatabaseIcon } from './icons.jsx'

const fmtRange = (a, b, unit = '') => {
  if (a === '' || a == null) return null
  const lo = Math.round(Number(a) * 100) / 100, hi = Math.round(Number(b ?? a) * 100) / 100
  return (lo === hi ? `${lo}` : `${lo}–${hi}`) + unit
}

// Shown after a suggested place is picked: what other students entered, and a choice to AutoFill.
export default function SuggestionCard({ entry, onFill, onDismiss }) {
  const rent = entry.rentMin === entry.rentMax ? formatBaht(entry.rentMin) : `${formatBaht(entry.rentMin)} – ${formatBaht(entry.rentMax).slice(1)}`
  const elec = entry.elecRate !== '' && entry.elecRate != null
    ? `${Number(entry.elecRate)} ฿/kWh${entry.elecUsageMin !== '' && entry.elecUsageMin != null ? ` · ${fmtRange(entry.elecUsageMin, entry.elecUsageMax, ' kWh')}` : ''}` : null
  const water = entry.waterRate !== '' && entry.waterRate != null
    ? `${Number(entry.waterRate)} ฿/m³${entry.waterUsageMin !== '' && entry.waterUsageMin != null ? ` · ${fmtRange(entry.waterUsageMin, entry.waterUsageMax, ' m³')}` : ''}` : null
  return (
    <div className="suggestion-card" role="group" aria-label="Values from other students">
      <div className="suggestion-card-head">
        <span className="icon-circle tone-blue sm"><DatabaseIcon size={16} /></span>
        <p>
          <strong>{entry.sample ? 'Example data' : `${entry.entries} ${entry.entries === 1 ? 'student' : 'students'} entered this place`}</strong>
          <span className="muted small">{entry.sample ? 'Not real entries yet.' : 'Lowest to highest of what they entered.'}</span>
        </p>
      </div>
      <dl>
        <div><dt>Rent (whole room)</dt><dd>{rent}</dd></div>
        {elec && <div><dt>Electricity</dt><dd>{elec}</dd></div>}
        {water && <div><dt>Water</dt><dd>{water}</dd></div>}
      </dl>
      <div className="suggestion-card-actions">
        <button type="button" className="btn btn-primary btn-sm" onClick={onFill}>AutoFill</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onDismiss}>Dismiss</button>
        <span className="muted small">You can change any number after.</span>
      </div>
    </div>
  )
}
