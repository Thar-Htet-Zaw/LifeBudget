// Simulation engine: how an expense estimate changes over 1–5 years with
// rent increases, price inflation, hot-season electricity and extra costs.
// Pure functions, like calc.js. All amounts are the user's share, in baht.
import { analyze, num, peopleCount } from './calc.js'

const isNum = (x) => Number.isFinite(x)
const orZero = (x) => (isNum(x) ? x : 0)
export const HOT_MONTHS = 3 // March–May
export const MAX_YEARS = 5

let counter = 0
export const newExtra = () => ({ id: 'x' + Date.now().toString(36) + (counter += 1), name: '', amount: '', kind: 'monthly', year: '1' })

export function emptyScenario() {
  return {
    base: { kind: 'current' }, // 'current' | 'plan' (planId) | 'snapshot' (estimate saved inside a simulation plan)
    years: '4',
    rent: { on: true, pct: '5' },
    inflation: { on: true, pct: '' },
    hot: { on: false, extraUnits: '' },
    extra: { on: false, items: [newExtra()] },
  }
}

export const SIM_CATEGORIES = [
  { key: 'accommodation', label: 'Accommodation', color: '#3B6FE0' },
  { key: 'utilities', label: 'Water & Electricity', color: '#7C5CE0' },
  { key: 'food', label: 'Food', color: '#F2A93B' },
  { key: 'transport', label: 'Transportation', color: '#2E9E6B' },
  { key: 'extra', label: 'Extra costs', color: '#D6457A' },
]

export function yearsOf(sc) {
  const y = Math.floor(num(sc.years))
  return isNum(y) ? Math.min(MAX_YEARS, Math.max(1, y)) : 4
}

// Extra cost of the hot season for ONE person per year (before inflation).
export function hotSeasonYearly(est, sc) {
  if (!sc.hot.on) return 0
  const rate = orZero(num(est.accommodation.elecRate))
  return (orZero(num(sc.hot.extraUnits)) * rate * HOT_MONTHS) / peopleCount(est.accommodation)
}

// Returns per-year rows and totals for the original estimate and the simulation.
export function simulate(est, sc) {
  const base = analyze(est).monthly
  const n = yearsOf(sc)
  const r = sc.rent.on ? orZero(num(sc.rent.pct)) / 100 : 0
  const inf = sc.inflation.on ? orZero(num(sc.inflation.pct)) / 100 : 0
  const hot = hotSeasonYearly(est, sc)
  const items = sc.extra.on ? sc.extra.items.filter((i) => i.name.trim() && orZero(num(i.amount)) > 0) : []

  const years = []
  for (let y = 1; y <= n; y++) {
    const rentF = Math.pow(1 + r, y - 1) // rent rises at the start of each new contract year
    const infF = Math.pow(1 + inf, y - 1) // prices rise each year
    const original = {
      accommodation: base.accommodation * 12, utilities: base.utilities * 12,
      food: base.food * 12, transport: base.transport * 12, extra: 0,
    }
    const extra = items.reduce((s, i) => s + (i.kind === 'monthly' ? orZero(num(i.amount)) * 12 : Number(i.year) === y ? orZero(num(i.amount)) : 0), 0)
    const simulated = {
      accommodation: original.accommodation * rentF,
      utilities: (original.utilities + hot) * infF,
      food: original.food * infF,
      transport: original.transport * infF,
      extra,
    }
    const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0)
    years.push({ year: y, original: round(original), simulated: round(simulated), originalTotal: Math.round(sum(original)), simulatedTotal: Math.round(sum(simulated)) })
  }
  const totals = (k) => SIM_CATEGORIES.reduce((acc, c) => ({ ...acc, [c.key]: years.reduce((s, y) => s + y[k][c.key], 0) }), {})
  const original = totals('original'), simulated = totals('simulated')
  const originalTotal = years.reduce((s, y) => s + y.originalTotal, 0)
  const simulatedTotal = years.reduce((s, y) => s + y.simulatedTotal, 0)
  return { years, original, simulated, originalTotal, simulatedTotal, difference: simulatedTotal - originalTotal, n }
}

function round(o) {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v)]))
}

// ---------- Validation ----------
export function validateScenario(est, sc) {
  const e = {}
  const pct = (path, v, lo, hi) => {
    const x = num(v)
    if (!isNum(x)) e[path] = 'Please enter a percentage.'
    else if (x < lo || x > hi) e[path] = `Use a value between ${lo}% and ${hi}%.`
  }
  if (sc.rent.on) pct('rent.pct', sc.rent.pct, 0, 30)
  if (sc.inflation.on) pct('inflation.pct', sc.inflation.pct, -5, 20)
  if (sc.hot.on) {
    if (!(orZero(num(est.accommodation.elecRate)) > 0)) e['hot.rate'] = 'Add your electricity rate in the Expense Calculator first.'
    const u = num(sc.hot.extraUnits)
    if (!isNum(u)) e['hot.extraUnits'] = 'Please enter the extra units per month.'
    else if (u <= 0) e['hot.extraUnits'] = 'Enter more than 0 units.'
  }
  if (sc.extra.on) {
    const n = yearsOf(sc)
    sc.extra.items.forEach((i, idx) => {
      const blank = !i.name.trim() && String(i.amount).trim() === ''
      if (blank && sc.extra.items.length > 1) return // an empty extra row is ignored
      if (!i.name.trim()) e[`extra.${idx}.name`] = 'Name this cost.'
      const a = num(i.amount)
      if (!isNum(a) || a <= 0) e[`extra.${idx}.amount`] = 'Enter an amount more than 0.'
      if (i.kind === 'once' && Number(i.year) > n) e[`extra.${idx}.year`] = `Pick a year from 1 to ${n}.`
    })
  }
  if (!sc.rent.on && !sc.inflation.on && !sc.hot.on && !sc.extra.on) e.none = 'Turn on at least one scenario.'
  return e
}
