import { formatBaht } from '../lib/format.js'
import { DatabaseIcon } from './icons.jsx'

// Shown after a suggested place is picked: what other students entered, and a choice to AutoFill.
export default function SuggestionCard({ entry, onFill, onDismiss }) {
  const rent = entry.rentMin === entry.rentMax ? formatBaht(entry.rentMin) : `${formatBaht(entry.rentMin)} – ${formatBaht(entry.rentMax).slice(1)}`
  const has = (v) => v !== '' && v != null
  const elec = has(entry.elecRate) ? `${Number(entry.elecRate)} ฿/kWh` : null
  const water = has(entry.waterRate) ? `${Number(entry.waterRate)} ฿/m³` : null
  return (
    <div className="suggestion-card" role="group" aria-label="Values from other students">
      <div className="suggestion-card-head">
        <span className="icon-circle tone-blue sm"><DatabaseIcon size={16} /></span>
        <p>
          <strong>{entry.sample ? 'Example data' : `${entry.entries} ${entry.entries === 1 ? 'student' : 'students'} entered this place`}</strong>
          <span className="muted small">{entry.sample ? 'Not real entries yet.' : 'Rent: lowest to highest they entered. Rates: the most common.'}</span>
        </p>
      </div>
      <dl>
        <div><dt>Rent (whole room)</dt><dd>{rent}</dd></div>
        {elec && <div><dt>Electricity rate</dt><dd>{elec}</dd></div>}
        {water && <div><dt>Water rate</dt><dd>{water}</dd></div>}
      </dl>
      <div className="suggestion-card-actions">
        <button type="button" className="btn btn-primary btn-sm" onClick={onFill}>AutoFill</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onDismiss}>Dismiss</button>
        <span className="muted small">Fills rent and rates. Add your own usage.</span>
      </div>
    </div>
  )
}
