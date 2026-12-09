import { NumberField, Row, Note, Subtotal, Toggle } from '../../components/forms.jsx'
import { TRANSPORT_METHODS, transportMethodCost, transportDays, MAX_DAYS } from '../../lib/calc.js'
import { formatBaht } from '../../lib/format.js'

export default function TransportStep({ data, set, errors }) {
  const total = transportDays(data)
  const over = total > MAX_DAYS
  const anyOn = TRANSPORT_METHODS.some(({ key }) => data[key].on)

  return (
    <>
      <p className="muted">Turn on every way you travel. Days for all methods together can be at most {MAX_DAYS}.</p>
      {errors.methods && <Note kind="error">{errors.methods}</Note>}
      <div className="option-list">
        {TRANSPORT_METHODS.map(({ key, label, desc, kind }) => {
          const m = data[key]
          const e = (f) => errors[`${key}.${f}`]
          const dayErr = e('days') || (over && m.on ? ' ' : null)
          return (
            <div key={key} className={'option-card' + (m.on ? ' on' : '')}>
              <div className="option-head static">
                <span><strong>{label}</strong><span className="muted small">{desc}</span></span>
                <Toggle checked={m.on} onChange={(v) => set(`${key}.on`, v)} label={label} />
              </div>
              {m.on && (
                <div className="option-body">
                  <Row>
                    <NumberField label="Days per month" value={m.days} onChange={(v) => set(`${key}.days`, v)} suffix="days" integer error={dayErr} />
                    {kind === 'trips' && <>
                      <NumberField label="Trips per day" value={m.trips} onChange={(v) => set(`${key}.trips`, v)} integer error={e('trips')} />
                      <NumberField label="Cost per trip (THB)" value={m.cost} onChange={(v) => set(`${key}.cost`, v)} suffix="THB" error={e('cost')} />
                    </>}
                    {kind === 'vehicle' && <>
                      <NumberField label="Fuel cost per day (THB)" value={m.fuel} onChange={(v) => set(`${key}.fuel`, v)} suffix="THB" error={e('fuel')} />
                      <NumberField label="Parking per month (THB)" value={m.parking} onChange={(v) => set(`${key}.parking`, v)} suffix="THB" hint="0 if free" error={e('parking')} />
                    </>}
                  </Row>
                  {kind === 'bike' && <>
                    <div className="inline-toggle">
                      <span>Bike is rented</span>
                      <Toggle checked={m.rented} onChange={(v) => set(`${key}.rented`, v)} label="Bike is rented" />
                    </div>
                    {m.rented && <Row><NumberField label="Bike rental fee per month (THB)" value={m.fee} onChange={(v) => set(`${key}.fee`, v)} suffix="THB" error={e('fee')} /></Row>}
                  </>}
                  <Subtotal amount={`${formatBaht(transportMethodCost(key, m))} / month`} />
                </div>
              )}
            </div>
          )
        })}
      </div>
      {anyOn && (
        <div className={'days-counter boxed ' + (over ? 'bad' : 'good')}>
          <span>Total travel days this month</span>
          <strong>{total} / {MAX_DAYS} days</strong>
        </div>
      )}
      {errors.days && <Note kind="error">{errors.days}</Note>}
    </>
  )
}
