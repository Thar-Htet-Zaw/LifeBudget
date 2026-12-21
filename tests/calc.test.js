import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  emptyEstimate, analyze, rentShare, utilities, foodMonthly, transportMonthly, transportDays,
  validateAccommodation, validateFood, validateTransport, isComplete, budgetStatus, num,
} from '../src/lib/calc.js'

// The example used in the Figma design: total ฿11,766 per month.
function figmaExample() {
  const e = emptyEstimate()
  Object.assign(e.accommodation, { rent: '12,000', people: '2', waterRate: '18', waterUsage: '12', elecRate: '4.5', elecUsage: '270' })
  e.food.mode = 'mixed'
  Object.assign(e.food.mixed, { meals: '3', cost: '50', eatOutDays: '15', cookDays: '15', groceryPerDay: '100' })
  Object.assign(e.transport.walk, { on: true, days: '6' })
  Object.assign(e.transport.bike, { on: true, days: '4', rented: true, fee: '300' })
  Object.assign(e.transport.bus, { on: true, days: '12', trips: '2', cost: '15' })
  Object.assign(e.transport.rail, { on: true, days: '8', trips: '2', cost: '40' })
  return e
}

test('num parses commas and treats empty as NaN', () => {
  assert.equal(num('12,000'), 12000)
  assert.ok(Number.isNaN(num('')))
})

test('rent is divided by people sharing', () => {
  assert.deepEqual(rentShare({ rentType: 'single', rent: '12000', people: '2' }), { min: 6000, typ: 6000, max: 6000 })
})

test('rent range gives best, typical (midpoint) and worst share', () => {
  assert.deepEqual(rentShare({ rentType: 'range', rentMin: '10000', rentMax: '14000', people: '2' }), { min: 5000, typ: 6000, max: 7000 })
})

test('water and electricity are split by people sharing', () => {
  const u = utilities({ waterRate: '18', waterUsage: '12', elecRate: '4.5', elecUsage: '270', people: '2' })
  assert.deepEqual(u.room, { min: 1431, typ: 1431, max: 1431 })
  assert.equal(u.share.typ, 715.5)
  assert.equal(u.isRange, false)
})

test('utilities are optional (blank = 0)', () => {
  assert.equal(utilities({ people: '1' }).share.typ, 0)
})

test('usage range gives min / typical / max, like rent', () => {
  const acc = { usageType: 'range', waterRate: '18', waterUsageMin: '10', waterUsageMax: '14', elecRate: '5', elecUsageMin: '200', elecUsageMax: '300', people: '2' }
  const u = utilities(acc)
  assert.deepEqual(u.room, { min: 1180, typ: 1466, max: 1752 }) // 180+1000 … 252+1500
  assert.deepEqual(u.share, { min: 590, typ: 733, max: 876 })
  const e = emptyEstimate()
  Object.assign(e.accommodation, { rent: '6000', people: '2', ...acc })
  e.food.mode = 'cook'; e.food.cook.groceryPerWeek = '700'; e.transport.walk.on = true; e.transport.walk.days = '20'
  const r = analyze(e)
  assert.equal(r.isRange, true)
  assert.deepEqual(r.utilities, { min: 590, typ: 733, max: 876 })
  assert.equal(r.total.max - r.total.min, 286)
  assert.equal(r.monthly.utilities, 733)
  // validation for range usage
  const v = validateAccommodation({ ...e.accommodation, elecUsageMax: '' })
  assert.ok(v.elecUsageMax)
  assert.equal(validateAccommodation({ ...e.accommodation, elecUsageMax: '100' }).elecUsageMax, 'Maximum must be at least the minimum.')
  assert.deepEqual(validateAccommodation(e.accommodation), {})
})

test('food: eat out, cook at home (weekly), mixed', () => {
  const f = emptyEstimate().food
  assert.equal(foodMonthly({ ...f, mode: 'eatOut', eatOut: { meals: '3', cost: '50', days: '30' } }), 4500)
  assert.equal(foodMonthly({ ...f, mode: 'cook', cook: { meals: '3', groceryPerWeek: '700' } }), 3000)
  assert.equal(foodMonthly({ ...f, mode: 'mixed', mixed: { meals: '3', cost: '50', eatOutDays: '15', cookDays: '15', groceryPerDay: '100' } }), 3750)
})

test('transport: walk is free, bike only costs when rented, vehicles = fuel x days + parking', () => {
  const t = emptyEstimate().transport
  t.walk = { on: true, days: '10' }
  t.bike = { on: true, days: '5', rented: false, fee: '300' }
  assert.equal(transportMonthly(t), 0)
  t.bike.rented = true
  assert.equal(transportMonthly(t), 300)
  t.motorbike = { on: true, days: '10', fuel: '40', parking: '200' }
  assert.equal(transportMonthly(t), 300 + 600)
})

test('methods that are switched off are ignored', () => {
  const t = emptyEstimate().transport
  t.bus = { on: false, days: '20', trips: '2', cost: '15' }
  assert.equal(transportMonthly(t), 0)
  assert.equal(transportDays(t), 0)
})

test('Figma example totals ฿11,766 per month (rounded to whole baht)', () => {
  const r = analyze(figmaExample())
  assert.equal(r.monthly.accommodation, 6000)
  assert.equal(r.monthly.utilities, 716)
  assert.equal(r.monthly.food, 3750)
  assert.equal(r.monthly.transport, 1300)
  assert.equal(r.total.typ, 11766)
  assert.ok(isComplete(figmaExample()))
})

test('accommodation validation', () => {
  const a = emptyEstimate().accommodation
  assert.ok(validateAccommodation(a).rent)
  assert.deepEqual(validateAccommodation({ ...a, rent: '5000' }), {})
  assert.ok(validateAccommodation({ ...a, rent: '5000', people: '0' }).people)
  assert.ok(validateAccommodation({ ...a, rent: '5000', people: '1.5' }).people)
  assert.ok(validateAccommodation({ ...a, rentType: 'range', rentMin: '9000', rentMax: '8000' }).rentMax)
  assert.ok(validateAccommodation({ ...a, rent: '5000', waterRate: '18' }).waterUsage)
})

test('food validation: mode required and mixed days at most 30', () => {
  const f = emptyEstimate().food
  assert.ok(validateFood(f).mode)
  const bad = { ...f, mode: 'mixed', mixed: { meals: '3', cost: '50', eatOutDays: '20', cookDays: '14', groceryPerDay: '100' } }
  assert.match(validateFood(bad).days, /34/)
  bad.mixed.cookDays = '10'
  assert.deepEqual(validateFood(bad), {})
})

test('transport validation: at least one method, days at most 30', () => {
  const t = emptyEstimate().transport
  assert.ok(validateTransport(t).methods)
  t.walk = { on: true, days: '20' }
  t.bus = { on: true, days: '14', trips: '2', cost: '15' }
  assert.match(validateTransport(t).days, /34/)
  t.bus.days = '10'
  assert.deepEqual(validateTransport(t), {})
  t.bike = { on: true, days: '0', rented: true, fee: '' }
  const e = validateTransport(t)
  assert.ok(e['bike.days'] && e['bike.fee'])
})

test('budget status: left or over', () => {
  assert.equal(budgetStatus({ budget: '' }, 1000), null)
  assert.deepEqual(budgetStatus({ budget: '15000' }, 11766), { budget: 15000, difference: 3234 })
})
