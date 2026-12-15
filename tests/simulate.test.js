import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emptyEstimate } from '../src/lib/calc.js'
import { emptyScenario, simulate, validateScenario, hotSeasonYearly, newExtra } from '../src/lib/simulate.js'

function est() {
  const e = emptyEstimate()
  Object.assign(e.accommodation, { rent: '12000', people: '2', waterRate: '18', waterUsage: '12', elecRate: '4.5', elecUsage: '270' })
  e.food.mode = 'mixed'
  Object.assign(e.food.mixed, { meals: '3', cost: '50', eatOutDays: '15', cookDays: '15', groceryPerDay: '100' })
  Object.assign(e.transport.walk, { on: true, days: '6' })
  Object.assign(e.transport.bike, { on: true, days: '4', rented: true, fee: '300' })
  Object.assign(e.transport.bus, { on: true, days: '12', trips: '2', cost: '15' })
  Object.assign(e.transport.rail, { on: true, days: '8', trips: '2', cost: '40' })
  return e // ฿11,766 / month: rent 6,000 · utilities 716 · food 3,750 · transport 1,300
}
const off = () => ({ ...emptyScenario(), rent: { on: false, pct: '' }, inflation: { on: false, pct: '' } })

test('no scenarios on: simulated equals original', () => {
  const r = simulate(est(), { ...off(), years: '2' })
  assert.equal(r.originalTotal, 11766 * 24)
  assert.equal(r.difference, 0)
})

test('rent +5% compounds each year; year 1 unchanged', () => {
  const r = simulate(est(), { ...off(), years: '3', rent: { on: true, pct: '5' } })
  assert.equal(r.years[0].simulated.accommodation, 72000)
  assert.equal(r.years[1].simulated.accommodation, 75600)
  assert.equal(r.years[2].simulated.accommodation, 79380)
})

test('inflation applies to food, transport and bills, not rent', () => {
  const r = simulate(est(), { ...off(), years: '2', inflation: { on: true, pct: '10' } })
  assert.equal(r.years[1].simulated.food, Math.round(3750 * 12 * 1.1))
  assert.equal(r.years[1].simulated.accommodation, 72000)
})

test('hot season: extra units × rate × 3 months ÷ people sharing', () => {
  const sc = { ...off(), hot: { on: true, extraUnits: '100' } }
  assert.equal(hotSeasonYearly(est(), sc), (100 * 4.5 * 3) / 2)
  assert.equal(simulate(est(), { ...sc, years: '1' }).difference, 675)
})

test('extra costs: monthly every year, one-time in its year', () => {
  const sc = { ...off(), years: '3', extra: { on: true, items: [
    { ...newExtra(), name: 'Gym', amount: '500', kind: 'monthly' },
    { ...newExtra(), name: 'Moving', amount: '3000', kind: 'once', year: '2' },
  ] } }
  const r = simulate(est(), sc)
  assert.deepEqual(r.years.map((y) => y.simulated.extra), [6000, 9000, 6000])
  assert.equal(r.difference, 21000)
})

test('years are limited to 1–5', () => {
  assert.equal(simulate(est(), { ...off(), years: '9' }).n, 5)
  assert.equal(simulate(est(), { ...off(), years: '0' }).n, 1)
})

test('validation', () => {
  assert.ok(validateScenario(est(), off()).none)
  assert.ok(validateScenario(est(), { ...off(), rent: { on: true, pct: '50' } })['rent.pct'])
  assert.ok(validateScenario(est(), { ...off(), inflation: { on: true, pct: '' } })['inflation.pct'])
  const noRate = est(); noRate.accommodation.elecRate = ''
  assert.ok(validateScenario(noRate, { ...off(), hot: { on: true, extraUnits: '50' } })['hot.rate'])
  assert.ok(validateScenario(est(), { ...off(), years: '2', extra: { on: true, items: [{ ...newExtra(), name: 'Laptop', amount: '20000', kind: 'once', year: '3' }] } })['extra.0.year'])
  assert.deepEqual(validateScenario(est(), { ...off(), rent: { on: true, pct: '3' } }), {})
})
