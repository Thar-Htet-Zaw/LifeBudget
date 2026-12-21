// LifeBudget calculation engine.
// Pure functions only: no React, no storage. Every amount is baht per month,
// and every "share" is what ONE person pays after dividing by people sharing.
//
// Form values arrive as strings (what the user typed). num() turns them into
// numbers; an empty field becomes NaN so validation can tell "empty" from 0.

export const MAX_DAYS = 30

export function num(value) {
  if (value === null || value === undefined) return NaN
  const text = String(value).replace(/,/g, '').trim()
  if (text === '') return NaN
  return Number(text)
}
const isNum = (x) => Number.isFinite(x)
const orZero = (x) => (isNum(x) ? x : 0)

// ---------- Empty form ----------
export function emptyEstimate() {
  return {
    accommodation: {
      name: '', // optional; named places can be shared to community suggestions
      share: true, // share anonymously when saved as a plan (logged-in users)
      suggestion: null, // community entry picked from suggestions, waiting for AutoFill / Dismiss
      autofilledFrom: null, autofilledSample: false, autofillBase: null, // set after AutoFill
      rentType: 'single', // 'single' | 'range'
      rent: '', rentMin: '', rentMax: '',
      people: '1',
      usageType: 'single', // water & electricity usage: 'single' | 'range' (one switch for both bills)
      waterRate: '', waterUsage: '', waterUsageMin: '', waterUsageMax: '',
      elecRate: '', elecUsage: '', elecUsageMin: '', elecUsageMax: '',
      fixedContract: '', // '' | 'yes' | 'no'  (optional, not used in totals)
      contractMonths: '',
    },
    food: {
      mode: '', // 'eatOut' | 'cook' | 'mixed'
      eatOut: { meals: '3', cost: '', days: '30' },
      cook: { meals: '3', groceryPerWeek: '' },
      mixed: { meals: '3', cost: '', eatOutDays: '', cookDays: '', groceryPerDay: '' },
    },
    transport: {
      walk: { on: false, days: '' },
      bike: { on: false, days: '', rented: false, fee: '' },
      bus: { on: false, days: '', trips: '2', cost: '' },
      rail: { on: false, days: '', trips: '2', cost: '' },
      taxi: { on: false, days: '', trips: '2', cost: '' },
      motorbike: { on: false, days: '', fuel: '', parking: '' },
      car: { on: false, days: '', fuel: '', parking: '' },
    },
    budget: '',
  }
}

// Which inputs each transport method asks for.
export const TRANSPORT_METHODS = [
  { key: 'walk', label: 'Walk', desc: 'Free: counted as ฿0.', kind: 'free' },
  { key: 'bike', label: 'Bike', desc: 'Your own bike is free. Turn on rental if you rent one.', kind: 'bike' },
  { key: 'bus', label: 'Bus', desc: 'Public bus or songthaew.', kind: 'trips' },
  { key: 'rail', label: 'BTS / MRT', desc: 'Sky train or subway.', kind: 'trips' },
  { key: 'taxi', label: 'Motorbike taxi / Ride-hailing', desc: 'Win, Grab, Bolt and similar.', kind: 'trips' },
  { key: 'motorbike', label: 'Own motorbike', desc: 'Fuel and parking.', kind: 'vehicle' },
  { key: 'car', label: 'Own car', desc: 'Fuel and parking.', kind: 'vehicle' },
]

// ---------- Per-category calculations ----------
export function peopleCount(acc) {
  const p = num(acc.people)
  return isNum(p) && p >= 1 ? Math.floor(p) : 1
}

// Rent share: { min, typ, max }. typ is the midpoint of a range.
export function rentShare(acc) {
  const p = peopleCount(acc)
  if (acc.rentType === 'range') {
    const lo = orZero(num(acc.rentMin)), hi = orZero(num(acc.rentMax))
    return { min: lo / p, typ: (lo + hi) / 2 / p, max: hi / p }
  }
  const r = orZero(num(acc.rent)) / p
  return { min: r, typ: r, max: r }
}

// Monthly usage of one bill ('water' | 'elec') as [min, max], whichever way it was entered.
export function usageRange(acc, bill) {
  return acc.usageType === 'range'
    ? [acc[bill + 'UsageMin'], acc[bill + 'UsageMax']]
    : [acc[bill + 'Usage'], acc[bill + 'Usage']]
}

// Water + electricity for the whole room, then the person's share. Each is { min, typ, max }
// (typ = middle), like rent; all three are equal when usage is a single value.
export function utilities(acc) {
  const bill = (key) => {
    const rate = orZero(num(acc[key + 'Rate']))
    const [lo, hi] = usageRange(acc, key).map((v) => orZero(num(v)))
    return { min: rate * lo, typ: (rate * lo + rate * hi) / 2, max: rate * hi }
  }
  const water = bill('water'), electricity = bill('elec')
  const room = { min: water.min + electricity.min, typ: water.typ + electricity.typ, max: water.max + electricity.max }
  const p = peopleCount(acc)
  const share = { min: room.min / p, typ: room.typ / p, max: room.max / p }
  return { water, electricity, room, share, isRange: room.min !== room.max }
}

export function foodMonthly(food) {
  if (food.mode === 'eatOut') {
    const f = food.eatOut
    return orZero(num(f.meals)) * orZero(num(f.cost)) * orZero(num(f.days))
  }
  if (food.mode === 'cook') {
    // Weekly groceries spread over a 30-day month.
    return (orZero(num(food.cook.groceryPerWeek)) * MAX_DAYS) / 7
  }
  if (food.mode === 'mixed') {
    const f = food.mixed
    return orZero(num(f.eatOutDays)) * orZero(num(f.meals)) * orZero(num(f.cost))
      + orZero(num(f.cookDays)) * orZero(num(f.groceryPerDay))
  }
  return 0
}

export function transportMethodCost(key, m) {
  if (!m || !m.on) return 0
  const method = TRANSPORT_METHODS.find((x) => x.key === key)
  switch (method?.kind) {
    case 'free': return 0
    case 'bike': return m.rented ? orZero(num(m.fee)) : 0
    case 'trips': return orZero(num(m.days)) * orZero(num(m.trips)) * orZero(num(m.cost))
    case 'vehicle': return orZero(num(m.days)) * orZero(num(m.fuel)) + orZero(num(m.parking))
    default: return 0
  }
}

export function transportDays(transport) {
  return TRANSPORT_METHODS.reduce((s, { key }) => s + (transport[key]?.on ? orZero(num(transport[key].days)) : 0), 0)
}

export function transportMonthly(transport) {
  return TRANSPORT_METHODS.reduce((s, { key }) => s + transportMethodCost(key, transport[key]), 0)
}

// ---------- Whole estimate ----------
export const CATEGORY_KEYS = ['accommodation', 'utilities', 'food', 'transport']

export function analyze(est) {
  // Amounts are rounded to whole baht so the numbers shown always add up.
  const r = rentShare(est.accommodation)
  const rent = { min: Math.round(r.min), typ: Math.round(r.typ), max: Math.round(r.max) }
  const u = utilities(est.accommodation).share
  const util = { min: Math.round(u.min), typ: Math.round(u.typ), max: Math.round(u.max) }
  const food = Math.round(foodMonthly(est.food))
  const transport = Math.round(transportMonthly(est.transport))
  const fixed = food + transport
  const total = { min: rent.min + util.min + fixed, typ: rent.typ + util.typ + fixed, max: rent.max + util.max + fixed }
  return {
    monthly: { accommodation: rent.typ, utilities: util.typ, food, transport },
    rent,
    utilities: util,
    total,
    isRange: total.min !== total.max,
    yearly: total.typ * 12,
  }
}

export function budgetStatus(est, monthlyTotal) {
  const b = num(est.budget)
  if (!isNum(b) || b <= 0) return null
  return { budget: b, difference: b - monthlyTotal } // + left, - over
}

export function projection(monthly, months) {
  return CATEGORY_KEYS.reduce((acc, k) => ({ ...acc, [k]: monthly[k] * months }), {})
}

// ---------- Validation ----------
// Each validator returns { fieldPath: message }. An empty object means valid.
function positive(errors, path, value, label) {
  const x = num(value)
  if (!isNum(x)) errors[path] = `Please enter ${label}.`
  else if (x <= 0) errors[path] = `${capital(label)} must be more than 0.`
}
function nonNegative(errors, path, value, label) {
  const x = num(value)
  if (!isNum(x)) errors[path] = `Please enter ${label}.`
  else if (x < 0) errors[path] = `${capital(label)} cannot be negative.`
}
function days(errors, path, value, { allowZero = false } = {}) {
  const x = num(value)
  if (!isNum(x)) errors[path] = 'Please enter the number of days.'
  else if (!Number.isInteger(x)) errors[path] = 'Use whole days.'
  else if (x < (allowZero ? 0 : 1)) errors[path] = allowZero ? 'Days cannot be negative.' : 'Enter at least 1 day.'
  else if (x > MAX_DAYS) errors[path] = `At most ${MAX_DAYS} days.`
}
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1)

export function validateAccommodation(acc) {
  const e = {}
  if (acc.rentType === 'range') {
    positive(e, 'rentMin', acc.rentMin, 'the minimum rent')
    positive(e, 'rentMax', acc.rentMax, 'the maximum rent')
    if (!e.rentMin && !e.rentMax && num(acc.rentMax) < num(acc.rentMin)) e.rentMax = 'Maximum must be at least the minimum.'
  } else {
    positive(e, 'rent', acc.rent, 'your monthly rent')
  }
  const p = num(acc.people)
  if (!isNum(p)) e.people = 'Please enter how many people share the room.'
  else if (!Number.isInteger(p) || p < 1) e.people = 'Use a whole number, 1 or more.'
  // Utilities are optional (some places include them in rent), but rate and usage go together.
  const filled = (v) => v !== '' && v != null
  for (const [bill, name] of [['water', 'water'], ['elec', 'electricity']]) {
    const rate = bill + 'Rate'
    const usages = acc.usageType === 'range'
      ? [[bill + 'UsageMin', `the minimum ${name} usage`], [bill + 'UsageMax', `the maximum ${name} usage`]]
      : [[bill + 'Usage', `the ${name} usage`]]
    const hasRate = filled(acc[rate])
    if (hasRate) nonNegative(e, rate, acc[rate], `the ${name} rate`)
    for (const [f, label] of usages) {
      if (filled(acc[f])) nonNegative(e, f, acc[f], label)
      else if (hasRate) e[f] = `Please enter ${label} too.`
    }
    if (!hasRate && usages.some(([f]) => filled(acc[f]))) e[rate] = `Please enter the ${name} rate too.`
    if (acc.usageType === 'range' && !e[bill + 'UsageMin'] && !e[bill + 'UsageMax']
      && filled(acc[bill + 'UsageMin']) && num(acc[bill + 'UsageMax']) < num(acc[bill + 'UsageMin'])) {
      e[bill + 'UsageMax'] = 'Maximum must be at least the minimum.'
    }
  }
  return e
}

export function validateFood(food) {
  const e = {}
  if (!food.mode) { e.mode = 'Choose how you usually eat.'; return e }
  if (food.mode === 'eatOut') {
    positive(e, 'eatOut.meals', food.eatOut.meals, 'meals per day')
    positive(e, 'eatOut.cost', food.eatOut.cost, 'the cost per meal')
    days(e, 'eatOut.days', food.eatOut.days)
  } else if (food.mode === 'cook') {
    positive(e, 'cook.meals', food.cook.meals, 'meals per day')
    positive(e, 'cook.groceryPerWeek', food.cook.groceryPerWeek, 'your weekly grocery cost')
  } else {
    const f = food.mixed
    positive(e, 'mixed.meals', f.meals, 'meals per day')
    positive(e, 'mixed.cost', f.cost, 'the eat-out cost per meal')
    days(e, 'mixed.eatOutDays', f.eatOutDays, { allowZero: true })
    days(e, 'mixed.cookDays', f.cookDays, { allowZero: true })
    positive(e, 'mixed.groceryPerDay', f.groceryPerDay, 'the grocery cost per day')
    if (!e['mixed.eatOutDays'] && !e['mixed.cookDays']) {
      const sum = num(f.eatOutDays) + num(f.cookDays)
      if (sum > MAX_DAYS) e.days = `Eat-out days and cook-at-home days add up to ${sum}. Please make them ${MAX_DAYS} or less.`
      else if (sum === 0) e.days = 'Enter at least 1 day.'
    }
  }
  return e
}

export function validateTransport(t) {
  const e = {}
  const active = TRANSPORT_METHODS.filter(({ key }) => t[key]?.on)
  if (active.length === 0) { e.methods = 'Turn on at least one way you travel.'; return e }
  for (const { key, kind } of active) {
    const m = t[key]
    days(e, `${key}.days`, m.days)
    if (kind === 'bike' && m.rented) positive(e, `${key}.fee`, m.fee, 'the rental fee')
    if (kind === 'trips') {
      positive(e, `${key}.trips`, m.trips, 'trips per day')
      nonNegative(e, `${key}.cost`, m.cost, 'the cost per trip')
    }
    if (kind === 'vehicle') {
      nonNegative(e, `${key}.fuel`, m.fuel, 'the fuel cost per day')
      nonNegative(e, `${key}.parking`, m.parking, 'the parking cost (0 if free)')
    }
  }
  const total = transportDays(t)
  if (total > MAX_DAYS) e.days = `Your travel days add up to ${total}. Please reduce them to ${MAX_DAYS} or less to continue.`
  return e
}

export const STEP_VALIDATORS = [
  (est) => validateAccommodation(est.accommodation),
  (est) => validateFood(est.food),
  (est) => validateTransport(est.transport),
]

export function isComplete(est) {
  return STEP_VALIDATORS.every((v) => Object.keys(v(est)).length === 0)
}
