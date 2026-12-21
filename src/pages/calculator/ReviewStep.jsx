import { CATEGORIES } from '../../lib/categories.js'
import { TRANSPORT_METHODS, utilities, peopleCount, num } from '../../lib/calc.js'
import { formatBaht } from '../../lib/format.js'

const STEP_OF = { accommodation: 0, utilities: 0, food: 1, transport: 2 }

const money = (r) => (Math.round(r.min) === Math.round(r.max) ? formatBaht(r.min) : `${formatBaht(r.min)} – ${formatBaht(r.max).slice(1)}`)

function details(est) {
  const a = est.accommodation, p = peopleCount(a)
  const u = utilities(a)
  const rent = a.rentType === 'range' ? `${formatBaht(num(a.rentMin))} – ${formatBaht(num(a.rentMax))}` : formatBaht(num(a.rent))
  const f = est.food
  const food = f.mode === 'eatOut' ? `Eat out · ${f.eatOut.meals} meals a day, ${f.eatOut.days} days`
    : f.mode === 'cook' ? `Cook at home · ${formatBaht(num(f.cook.groceryPerWeek))} groceries a week`
    : `Mixed · ${f.mixed.eatOutDays} days eating out, ${f.mixed.cookDays} days cooking`
  const methods = TRANSPORT_METHODS.filter(({ key }) => est.transport[key].on)
    .map(({ key, label }) => (key === 'bike' && est.transport.bike.rented ? 'Bike (rented)' : label))
  return {
    accommodation: `${rent} rent · ${p} ${p > 1 ? 'people' : 'person'} sharing`,
    utilities: u.room.max > 0 ? `Water ${money(u.water)} + Electricity ${money(u.electricity)} for the room` : 'Included in rent / not entered',
    food,
    transport: methods.join(', '),
  }
}

export default function ReviewStep({ est, result, goTo }) {
  const d = details(est)
  return (
    <>
      {CATEGORIES.map((c) => (
        <div key={c.key} className="review-row">
          <span className="dot" style={{ background: c.color }} />
          <div className="grow"><strong>{c.label}</strong><span className="muted small">{d[c.key]}</span></div>
          <strong className="amount">{formatBaht(result.monthly[c.key])}</strong>
          <button type="button" className="link-button" onClick={() => goTo(STEP_OF[c.key])}>Edit</button>
        </div>
      ))}
      <div className="review-total">
        <span>Your monthly total</span>
        <strong>{result.isRange ? `${formatBaht(result.total.min)} – ${formatBaht(result.total.max)}` : formatBaht(result.total.typ)}</strong>
      </div>
    </>
  )
}
