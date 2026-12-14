// Comparison engine: any number of accommodations, each giving a
// best / typical / worst monthly cost for ONE person (after sharing).
// Pure functions only, like calc.js.
import { num } from './calc.js'

const isNum = (x) => Number.isFinite(x)
const orZero = (x) => (isNum(x) ? x : 0)

// Quick-pick presets (baht per month, min–max).
export const FOOD_PRESETS = [
  { key: 'cook', label: 'Cook at home', min: 2500, max: 3500 },
  { key: 'mixed', label: 'Mixed', min: 3500, max: 4500 },
  { key: 'eatOut', label: 'Eat out', min: 4500, max: 6000 },
]
export const TRANSPORT_PRESETS = [
  { key: 'walkBike', label: 'Walk / Bike', min: 0, max: 300 },
  { key: 'public', label: 'Public transport', min: 800, max: 1300 },
  { key: 'taxi', label: 'Motorbike taxi', min: 1500, max: 2500 },
  { key: 'vehicle', label: 'Own vehicle', min: 2000, max: 3500 },
]

let counter = 0
export function emptyPlace() {
  counter += 1
  return {
    id: Date.now().toString(36) + counter,
    name: '', location: '',
    rentMin: '', rentMax: '',
    people: '1',
    food: { mode: 'quick', preset: 'mixed', min: '', max: '' }, // mode: 'estimate' | 'quick' | 'custom'
    transport: { mode: 'quick', preset: 'public', min: '', max: '' },
    elec: { rate: '', usageMin: '', usageMax: '' },
    water: { rate: '', usageMin: '', usageMax: '' },
    share: true, // share anonymously with the community (opt-out)
    autofilledFrom: null, // number of community entries used, if autofilled
  }
}

// Copy a community entry into a place (keeps the user's food/transport choices).
export function applyCommunity(place, entry) {
  return {
    ...place,
    name: entry.name,
    location: entry.location,
    rentMin: String(entry.rentMin),
    rentMax: String(entry.rentMax),
    people: String(entry.people),
    elec: { rate: String(entry.elecRate), usageMin: String(entry.elecUsageMin), usageMax: String(entry.elecUsageMax) },
    water: { rate: String(entry.waterRate), usageMin: String(entry.waterUsageMin), usageMax: String(entry.waterUsageMax) },
    autofilledFrom: entry.entries,
  }
}

const range = (min, max) => ({ min, max, typ: (min + max) / 2 })

function people(place) {
  const p = num(place.people)
  return isNum(p) && p >= 1 ? Math.floor(p) : 1
}

// Food or transport range. `estimate` is the user's calculator value (or null).
function categoryRange(cat, presets, estimate) {
  if (cat.mode === 'estimate') return isNum(estimate) ? range(estimate, estimate) : range(0, 0)
  if (cat.mode === 'custom') return range(orZero(num(cat.min)), orZero(num(cat.max)))
  const p = presets.find((x) => x.key === cat.preset) || presets[0]
  return range(p.min, p.max)
}

// Utilities for the whole room, given usage min/max; then split.
function utilityRange(place) {
  const lo = orZero(num(place.elec.rate)) * orZero(num(place.elec.usageMin)) + orZero(num(place.water.rate)) * orZero(num(place.water.usageMin))
  const hi = orZero(num(place.elec.rate)) * orZero(num(place.elec.usageMax)) + orZero(num(place.water.rate)) * orZero(num(place.water.usageMax))
  const n = people(place)
  return { room: range(lo, hi), share: range(lo / n, hi / n) }
}

const round = (r) => ({ min: Math.round(r.min), typ: Math.round(r.typ), max: Math.round(r.max) })

// estimates: { food, transport } monthly values from the calculator, or nulls.
export function placeCost(place, estimates = {}) {
  const n = people(place)
  const rent = round(range(orZero(num(place.rentMin)) / n, orZero(num(place.rentMax)) / n))
  const utilities = round(utilityRange(place).share)
  const food = round(categoryRange(place.food, FOOD_PRESETS, estimates.food ?? null))
  const transport = round(categoryRange(place.transport, TRANSPORT_PRESETS, estimates.transport ?? null))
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
  const lo = num(place.rentMin), hi = num(place.rentMax)
  if (!isNum(lo)) e.rentMin = 'Please enter the minimum rent.'
  else if (lo <= 0) e.rentMin = 'Rent must be more than 0.'
  if (!isNum(hi)) e.rentMax = 'Please enter the maximum rent (same as minimum if fixed).'
  else if (isNum(lo) && hi < lo) e.rentMax = 'Maximum must be at least the minimum.'
  const p = num(place.people)
  if (!isNum(p) || !Number.isInteger(p) || p < 1) e.people = 'Use a whole number, 1 or more.'
  for (const [key, label, est] of [['food', 'food', estimates.food], ['transport', 'transport', estimates.transport]]) {
    const c = place[key]
    if (c.mode === 'estimate' && !isNum(est)) e[key + '.mode'] = 'Finish the Expense Calculator first, or choose another option.'
    if (c.mode === 'custom') {
      const a = num(c.min), b = num(c.max)
      if (!isNum(a) || a < 0) e[key + '.min'] = `Enter the minimum ${label} cost.`
      if (!isNum(b) || b < 0) e[key + '.max'] = `Enter the maximum ${label} cost.`
      else if (isNum(a) && b < a) e[key + '.max'] = 'Maximum must be at least the minimum.'
    }
  }
  // Utilities are optional; but a rate needs usage and min ≤ max.
  for (const [key, label] of [['elec', 'electricity'], ['water', 'water']]) {
    const u = place[key]
    const filled = [u.rate, u.usageMin, u.usageMax].map((v) => String(v).trim() !== '')
    if (filled.some(Boolean) && !filled.every(Boolean)) {
      if (!filled[0]) e[key + '.rate'] = `Enter the ${label} rate.`
      if (!filled[1]) e[key + '.usageMin'] = 'Enter the minimum usage.'
      if (!filled[2]) e[key + '.usageMax'] = 'Enter the maximum usage.'
    }
    if (filled[1] && filled[2] && num(u.usageMax) < num(u.usageMin)) e[key + '.usageMax'] = 'Maximum must be at least the minimum.'
    for (const f of ['rate', 'usageMin', 'usageMax']) if (String(u[f]).trim() !== '' && !(num(u[f]) >= 0)) e[`${key}.${f}`] = 'Enter a number, 0 or more.'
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
