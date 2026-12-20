import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emptyPlace, applyCommunity, placeCost, validatePlace, rankPlaces, letterFor } from '../src/lib/compare.js'
import { searchCommunity } from '../src/lib/communityData.js'

function place(over = {}) {
  return { ...emptyPlace(), name: 'X', rentMin: '8000', rentMax: '9000', people: '2',
    food: { mode: 'custom', min: '3500', max: '4500' }, transport: { mode: 'custom', min: '800', max: '1300' }, ...over }
}

test('rent range is split by people sharing', () => {
  const c = placeCost(place())
  assert.deepEqual(c.parts.rent, { min: 4000, typ: 4250, max: 4500 })
})

test('utilities: rate x usage min/max, split by people', () => {
  const c = placeCost(place({ elec: { rate: '8', usageMin: '220', usageMax: '280' }, water: { rate: '18', usageMin: '10', usageMax: '14' } }))
  // room 1,940 – 2,492 → share 970 – 1,246
  assert.deepEqual(c.parts.utilities, { min: 970, typ: 1108, max: 1246 })
})

test('food and transport: custom range and my estimate', () => {
  const custom = placeCost(place({ food: { mode: 'custom', min: '3000', max: '4500' }, transport: { mode: 'custom', min: '600', max: '1000' } }))
  assert.deepEqual(custom.parts.food, { min: 3000, typ: 3750, max: 4500 })
  assert.deepEqual(custom.parts.transport, { min: 600, typ: 800, max: 1000 })
  const est = placeCost(place({ food: { mode: 'estimate' }, transport: { mode: 'estimate' } }), { food: 3750, transport: 1300 })
  assert.deepEqual(est.parts.food, { min: 3750, typ: 3750, max: 3750 })
  assert.equal(est.parts.transport.typ, 1300)
})

test('new places start with my estimate only when it exists', () => {
  assert.equal(emptyPlace(true).food.mode, 'estimate')
  assert.equal(emptyPlace(false).transport.mode, 'custom')
})

test('total adds up parts for min, typ and max', () => {
  const c = placeCost(place())
  for (const k of ['min', 'typ', 'max']) assert.equal(c.total[k], c.parts.rent[k] + c.parts.utilities[k] + c.parts.food[k] + c.parts.transport[k])
})

test('validation', () => {
  assert.ok(validatePlace(emptyPlace()).name)
  assert.ok(validatePlace(place({ food: { mode: 'custom', min: '', max: '' } }))['food.min'])
  assert.deepEqual(validatePlace(place()), {})
  assert.ok(validatePlace(place({ rentMax: '7000' })).rentMax)
  assert.ok(validatePlace(place({ food: { mode: 'estimate' } }))['food.mode'])
  assert.deepEqual(validatePlace(place({ food: { mode: 'estimate' } }), { food: 3000 }), {})
  assert.ok(validatePlace(place({ elec: { rate: '8', usageMin: '', usageMax: '' } }))['elec.usageMin'])
  assert.ok(validatePlace(place({ transport: { mode: 'custom', min: '900', max: '500' } }))['transport.max'])
})

test('ranking by typical, best and worst case', () => {
  const a = place({ name: 'A', rentMin: '8000', rentMax: '8000' })       // fixed
  const b = place({ name: 'B', rentMin: '5000', rentMax: '12000' })      // wide range
  const typ = rankPlaces([a, b], {}, 'typ').map((r) => r.place.name)
  const best = rankPlaces([a, b], {}, 'min').map((r) => r.place.name)
  const worst = rankPlaces([a, b], {}, 'max').map((r) => r.place.name)
  assert.deepEqual(typ, ['A', 'B'])   // 8500 vs 8000+... typ B = 4250 rent vs A 4000
  assert.deepEqual(best, ['B', 'A'])
  assert.deepEqual(worst, ['A', 'B'])
})

test('community search and autofill', () => {
  const hits = searchCommunity('baan suan')
  assert.equal(hits[0].name, 'Baan Suan Dormitory')
  assert.equal(searchCommunity('b').length, 0)
  const filled = applyCommunity(emptyPlace(), hits[0])
  assert.equal(filled.rentMin, '4500')
  assert.equal(filled.autofilledFrom, 18)
  assert.ok(validatePlace(filled)['food.min'])  // autofill does not invent food/transport
})

test('letters', () => {
  assert.equal(letterFor(0), 'A'); assert.equal(letterFor(25), 'Z'); assert.equal(letterFor(26), '27')
})

test('shouldShare: own numbers yes, untouched autofill no, changed autofill yes', async () => {
  const { shouldShare } = await import('../src/lib/compare.js')
  const entry = { name: 'Lanna Dorm', location: 'Gate 1', entries: 4, rentMin: 3000, rentMax: 4000, people: 2,
    elecRate: 8, elecUsageMin: 80, elecUsageMax: 120, waterRate: 18, waterUsageMin: 3, waterUsageMax: 6, sample: false }
  const typed = { ...emptyPlace(false), name: 'My Place', rentMin: '3500', rentMax: '3500', people: '1' }
  assert.equal(shouldShare(typed), true)
  assert.equal(shouldShare({ ...typed, share: false }), false)
  const auto = applyCommunity(emptyPlace(false), entry)
  assert.equal(shouldShare(auto), false)
  assert.equal(shouldShare({ ...auto, rentMax: '4500' }), true)
  assert.equal(shouldShare({ ...auto, elec: { ...auto.elec, rate: '7' } }), true)
  assert.equal(shouldShare({ ...auto, rentMin: '3000.0' }), false) // same number
  assert.equal(shouldShare({ ...auto, location: 'Gate 2' }), false) // only location changed
  const sample = applyCommunity(emptyPlace(false), { ...entry, sample: true })
  assert.equal(shouldShare(sample), false)
  assert.equal(shouldShare({ ...sample, rentMin: '2800' }), true)
  assert.equal(shouldShare({ ...auto, autofillBase: undefined }), false) // old saved autofill
})
