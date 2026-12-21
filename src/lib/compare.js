// Comparison engine: any number of accommodations, each giving a
// best / typical / worst monthly cost for ONE person (after sharing).
// Pure functions only, like calc.js.
import { num } from './calc.js'

const isNum = (x) => Number.isFinite(x)
const orZero = (x) => (isNum(x) ? x : 0)

// Food and transport per place come ONLY from the user: their calculator
// estimate, or a range they type. There are no fixed presets, because costs
// vary too much by area to defend one number for everyone.
//
// PLANNED (needs real user data, after Supabase): a "Students here spend…"
// option that suggests food/transport ranges from what other users living at
// or near the same accommodation reported (e.g. 25th–75th percentile), shown
// only when that place has enough entries. See README → Planned.

let counter = 0
// hasEstimate: start with 'Use my estimate' when the calculator is finished.
export function emptyPlace(hasEstimate = false) {
  counter += 1
  return {
    id: Date.now().toString(36) + counter,
    name: '',
    rentType: 'single', // 'single' | 'range' (places saved before this option are treated as range)
    rent: '', rentMin: '', rentMax: '',
    people: '1',
    food: { mode: hasEstimate ? 'estimate' : 'custom', min: '', max: '' }, // mode: 'estimate' | 'custom'
    transport: { mode: hasEstimate ? 'estimate' : 'custom', min: '', max: '' },
    usageType: 'single', // water & electricity usage: 'single' | 'range' (older places are treated as range)
    elec: { rate: '', usage: '', usageMin: '', usageMax: '' },
    water: { rate: '', usage: '', usageMin: '', usageMax: '' },
    share: true, // share anonymously with the community (opt-out)
    suggestion: null, // community entry picked from suggestions, waiting for AutoFill / Dismiss
    autofilledFrom: null, // number of community entries used, if autofilled
  }
}

const str = (v) => (v === null || v === undefined ? '' : String(Math.round(Number(v) * 100) / 100))

// Monthly usage of one bill ('elec' | 'water') as [min, max] strings, whichever way it was entered.
export function usageOf(p, key) {
  const u = p[key] || {}
  return p.usageType === 'single' ? [u.usage, u.usage] : [u.usageMin, u.usageMax]
}

// Rent as [min, max] strings, whichever way it was entered.
export function rentRange(p) {
  return p.rentType === 'single' ? [p.rent, p.rent] : [p.rentMin, p.rentMax]
}

// AutoFill: copy a community entry's FIXED values into a place: the rent range (lowest to
// highest that students entered, typos left out) and the water/electricity rates (most
// common value). Usage, people sharing and food/transport are personal, so they stay as
// the user set them.
export function applyCommunity(place, entry) {
  const single = Number(entry.rentMin) === Number(entry.rentMax)
  const out = {
    ...place,
    name: entry.name,
    suggestion: null,
    rentType: single ? 'single' : 'range',
    rent: single ? String(entry.rentMin) : '',
    rentMin: single ? '' : String(entry.rentMin),
    rentMax: single ? '' : String(entry.rentMax),
    elec: { ...place.elec, rate: str(entry.elecRate) },
    water: { ...place.water, rate: str(entry.waterRate) },
    autofilledFrom: entry.entries,
    autofilledSample: Boolean(entry.sample),
  }
  out.autofillBase = sharedValues(out)
  return out
}

// ---------- Expense Calculator ↔ places ----------
// The calculator's accommodation step as a place (single usage → min = max).
export function placeFromAccommodation(acc) {
  return {
    name: acc.name || '',
    rentType: acc.rentType === 'range' ? 'range' : 'single',
    rent: acc.rent, rentMin: acc.rentMin, rentMax: acc.rentMax,
    people: acc.people,
    usageType: acc.usageType === 'range' ? 'range' : 'single',
    elec: { rate: acc.elecRate, usage: acc.elecUsage, usageMin: acc.elecUsageMin, usageMax: acc.elecUsageMax },
    water: { rate: acc.waterRate, usage: acc.waterUsage, usageMin: acc.waterUsageMin, usageMax: acc.waterUsageMax },
    share: acc.share !== false,
    autofilledFrom: acc.autofilledFrom || null,
    autofilledSample: Boolean(acc.autofilledSample),
    autofillBase: acc.autofillBase || null,
  }
}

// Comparison's "Fill from my estimate": everything from the calculator.
export function placeFromEstimate(place, est) {
  const from = placeFromAccommodation(est.accommodation)
  // If the user changed the suggested numbers in the calculator, they are their own now.
  if (from.autofilledFrom && shouldShare({ ...from, share: true, name: from.name || 'x' })) {
    Object.assign(from, { autofilledFrom: null, autofilledSample: false, autofillBase: null })
  }
  return {
    ...place,
    ...from,
    name: from.name.trim() || place.name,
    share: place.share,
    suggestion: null,
    food: { ...place.food, mode: 'estimate' },
    transport: { ...place.transport, mode: 'estimate' },
  }
}

// AutoFill in the calculator: rent and the water/electricity rates only (usage and people stay the user's).
export function applyCommunityToAccommodation(acc, entry) {
  const single = Number(entry.rentMin) === Number(entry.rentMax)
  const out = {
    ...acc,
    name: entry.name,
    suggestion: null,
    rentType: single ? 'single' : 'range',
    rent: single ? String(entry.rentMin) : acc.rent,
    rentMin: single ? acc.rentMin : String(entry.rentMin),
    rentMax: single ? acc.rentMax : String(entry.rentMax),
    elecRate: str(entry.elecRate),
    waterRate: str(entry.waterRate),
    autofilledFrom: entry.entries,
    autofilledSample: Boolean(entry.sample),
  }
  out.autofillBase = sharedValues(placeFromAccommodation(out))
  return out
}

// The values AutoFill fills in (rent and rates), as plain strings, so we can tell if the user
// changed any. Only then is the entry their own; otherwise saving it would just copy the
// community values back. Usage and people sharing are never autofilled, so they don't count.
function sharedValues(p) {
  const [rentMin, rentMax] = rentRange(p)
  return [rentMin, rentMax, p.elec?.rate, p.water?.rate].map((v) => String(v ?? '').trim())
}

// Share a place only if it holds the user's own numbers: typed in themselves, or
// autofilled and then changed. Autofilled values left as they are would just copy
// the typical values (or sample data) back into the community list.
export function shouldShare(place) {
  if (!place.share || !place.name?.trim()) return false
  if (!place.autofilledFrom) return true
  if (!Array.isArray(place.autofillBase)) return false // autofilled before this check existed
  const now = sharedValues(place)
  return now.some((v, i) => Number(v) !== Number(place.autofillBase[i]) || (v === '') !== (place.autofillBase[i] === ''))
}

const range = (min, max) => ({ min, max, typ: (min + max) / 2 })

function people(place) {
  const p = num(place.people)
  return isNum(p) && p >= 1 ? Math.floor(p) : 1
}

// Food or transport range. `estimate` is the user's calculator value (or null).
// Anything that is not 'estimate' is treated as a custom range.
function categoryRange(cat, estimate) {
  if (cat.mode === 'estimate') return isNum(estimate) ? range(estimate, estimate) : range(0, 0)
  return range(orZero(num(cat.min)), orZero(num(cat.max)))
}

// Utilities for the whole room, given usage min/max; then split.
function utilityRange(place) {
  const [eLo, eHi] = usageOf(place, 'elec'), [wLo, wHi] = usageOf(place, 'water')
  const lo = orZero(num(place.elec.rate)) * orZero(num(eLo)) + orZero(num(place.water.rate)) * orZero(num(wLo))
  const hi = orZero(num(place.elec.rate)) * orZero(num(eHi)) + orZero(num(place.water.rate)) * orZero(num(wHi))
  const n = people(place)
  return { room: range(lo, hi), share: range(lo / n, hi / n) }
}

const round = (r) => ({ min: Math.round(r.min), typ: Math.round(r.typ), max: Math.round(r.max) })

// estimates: { food, transport } monthly values from the calculator, or nulls.
export function placeCost(place, estimates = {}) {
  const n = people(place)
  const [rMin, rMax] = rentRange(place)
  const rent = round(range(orZero(num(rMin)) / n, orZero(num(rMax)) / n))
  const utilities = round(utilityRange(place).share)
  const food = round(categoryRange(place.food, estimates.food ?? null))
  const transport = round(categoryRange(place.transport, estimates.transport ?? null))
  const parts = { rent, utilities, food, transport }
  const total = ['min', 'typ', 'max'].reduce((acc, k) => ({ ...acc, [k]: rent[k] + utilities[k] + food[k] + transport[k] }), {})
  return { parts, total, people: n }
}

export function roomUtilities(place) {
  return round(utilityRange(place).room)
}

// ---------- Validation ----------
export function validatePlace(place, estimates = {}) {
  const e = {}
  if (!place.name.trim()) e.name = 'Please enter a name for this place.'
  if (place.rentType === 'single') {
    const r = num(place.rent)
    if (!isNum(r)) e.rent = 'Please enter the monthly rent.'
    else if (r <= 0) e.rent = 'Rent must be more than 0.'
  } else {
    const lo = num(place.rentMin), hi = num(place.rentMax)
    if (!isNum(lo)) e.rentMin = 'Please enter the minimum rent.'
    else if (lo <= 0) e.rentMin = 'Rent must be more than 0.'
    if (!isNum(hi)) e.rentMax = 'Please enter the maximum rent.'
    else if (isNum(lo) && hi < lo) e.rentMax = 'Maximum must be at least the minimum.'
  }
  const p = num(place.people)
  if (!isNum(p) || !Number.isInteger(p) || p < 1) e.people = 'Use a whole number, 1 or more.'
  for (const [key, label, est] of [['food', 'food', estimates.food], ['transport', 'transport', estimates.transport]]) {
    const c = place[key]
    if (c.mode === 'estimate' && !isNum(est)) e[key + '.mode'] = 'Finish the Expense Calculator first, or choose another option.'
    if (c.mode !== 'estimate') {
      const a = num(c.min), b = num(c.max)
      if (!isNum(a) || a < 0) e[key + '.min'] = `Enter the minimum ${label} cost.`
      if (!isNum(b) || b < 0) e[key + '.max'] = `Enter the maximum ${label} cost.`
      else if (isNum(a) && b < a) e[key + '.max'] = 'Maximum must be at least the minimum.'
    }
  }
  // Utilities are optional; but a rate needs usage and min ≤ max.
  const single = place.usageType === 'single'
  for (const [key, label] of [['elec', 'electricity'], ['water', 'water']]) {
    const u = place[key]
    const fields = single ? ['rate', 'usage'] : ['rate', 'usageMin', 'usageMax']
    const msg = { rate: `Enter the ${label} rate.`, usage: 'Enter your usage.', usageMin: 'Enter the minimum usage.', usageMax: 'Enter the maximum usage.' }
    const filled = fields.map((f) => String(u[f] ?? '').trim() !== '')
    if (filled.some(Boolean) && !filled.every(Boolean)) fields.forEach((f, i) => { if (!filled[i]) e[`${key}.${f}`] = msg[f] })
    if (!single && filled[1] && filled[2] && num(u.usageMax) < num(u.usageMin)) e[key + '.usageMax'] = 'Maximum must be at least the minimum.'
    for (const f of fields) if (String(u[f] ?? '').trim() !== '' && !(num(u[f]) >= 0)) e[`${key}.${f}`] = 'Enter a number, 0 or more.'
  }
  return e
}

// Basis: 'typ' | 'min' | 'max'. Returns places with cost, cheapest first.
export function rankPlaces(places, estimates, basis = 'typ') {
  return places
    .map((p, i) => ({ place: p, index: i, cost: placeCost(p, estimates) }))
    .sort((a, b) => a.cost.total[basis] - b.cost.total[basis] || a.index - b.index)
}

// A, B, ... Z, then 27, 28 ...
export const letterFor = (i) => (i < 26 ? String.fromCharCode(65 + i) : String(i + 1))
