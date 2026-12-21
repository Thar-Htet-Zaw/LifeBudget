import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emptyPlace, applyCommunity, placeCost, validatePlace, rankPlaces, letterFor } from '../src/lib/compare.js'
import { searchCommunity } from '../src/lib/communityData.js'

function place(over = {}) {
  return { ...emptyPlace(), name: 'X', rentType: 'range', usageType: 'range', rentMin: '8000', rentMax: '9000', people: '2',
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
  const sample = applyCommunity(emptyPlace(false), { ...entry, sample: true })
  assert.equal(shouldShare(sample), false)
  assert.equal(shouldShare({ ...sample, rentMin: '2800' }), true)
  assert.equal(shouldShare({ ...auto, autofillBase: undefined }), false) // old saved autofill
})

test('single rent value works like a fixed range', async () => {
  const { rentRange } = await import('../src/lib/compare.js')
  const p = { ...emptyPlace(), name: 'S', rentType: 'single', rent: '6000', people: '2', food: { mode: 'custom', min: '0', max: '0' }, transport: { mode: 'custom', min: '0', max: '0' } }
  assert.deepEqual(rentRange(p), ['6000', '6000'])
  assert.deepEqual(placeCost(p).parts.rent, { min: 3000, typ: 3000, max: 3000 })
  assert.equal(validatePlace({ ...p, rent: '' }).rent, 'Please enter the monthly rent.')
  assert.equal(validatePlace(p).rent, undefined)
  assert.equal(emptyPlace().rentType, 'single')
})

test('fill from estimate copies the whole accommodation', async () => {
  const { placeFromEstimate } = await import('../src/lib/compare.js')
  const { emptyEstimate } = await import('../src/lib/calc.js')
  const est = emptyEstimate()
  Object.assign(est.accommodation, { name: 'Lanna Dorm', rentType: 'single', rent: '6000', people: '2', elecRate: '8', elecUsage: '120', waterRate: '18', waterUsage: '5' })
  const p = placeFromEstimate(emptyPlace(), est)
  assert.equal(p.name, 'Lanna Dorm'); assert.equal(p.rent, '6000'); assert.equal(p.people, '2')
  assert.equal(p.usageType, 'single')
  assert.deepEqual(p.elec, { rate: '8', usage: '120', usageMin: '', usageMax: '' })
  assert.deepEqual(p.water, { rate: '18', usage: '5', usageMin: '', usageMax: '' })
  assert.equal(p.food.mode, 'estimate'); assert.equal(p.transport.mode, 'estimate')
  const unnamed = placeFromEstimate({ ...emptyPlace(), name: 'Typed' }, emptyEstimate())
  assert.equal(unnamed.name, 'Typed')
})

test('calculator suggestion fills accommodation; shared only after a change', async () => {
  const { applyCommunityToAccommodation, placeFromAccommodation, shouldShare } = await import('../src/lib/compare.js')
  const { emptyEstimate } = await import('../src/lib/calc.js')
  const acc = applyCommunityToAccommodation(emptyEstimate().accommodation, { name: 'Lanna Dorm', entries: 3, rentMin: 3000, rentMax: 4000, people: 2,
    elecRate: 8, elecUsageMin: 80, elecUsageMax: 120, waterRate: 18, waterUsageMin: 4, waterUsageMax: 6, sample: false })
  assert.equal(acc.rentType, 'range'); assert.equal(acc.rentMin, '3000'); assert.equal(acc.elecRate, '8'); assert.equal(acc.elecUsage, ''); assert.equal(acc.waterUsage, '')
  assert.equal(shouldShare(placeFromAccommodation(acc)), false)
  assert.equal(shouldShare(placeFromAccommodation({ ...acc, elecUsage: '140' })), false) // usage only
  assert.equal(shouldShare(placeFromAccommodation({ ...acc, elecRate: '7' })), true)
  assert.equal(shouldShare(placeFromAccommodation({ ...acc, share: false, elecRate: '7' })), false)
  const own = { ...emptyEstimate().accommodation, name: 'Mine', rent: '5000' }
  assert.equal(shouldShare(placeFromAccommodation(own)), true)
  assert.equal(shouldShare(placeFromAccommodation({ ...own, name: '' })), false)
})

test('fill from estimate: changed suggestion counts as own numbers', async () => {
  const { placeFromEstimate, applyCommunityToAccommodation } = await import('../src/lib/compare.js')
  const { emptyEstimate } = await import('../src/lib/calc.js')
  const est = emptyEstimate()
  est.accommodation = applyCommunityToAccommodation(est.accommodation, { name: 'Lanna Dorm', entries: 18, rentMin: 4500, rentMax: 6000, people: 2,
    elecRate: 8, elecUsageMin: 220, elecUsageMax: 280, waterRate: 18, waterUsageMin: 10, waterUsageMax: 14, sample: true })
  assert.equal(placeFromEstimate(emptyPlace(), est).autofilledFrom, 18) // untouched: still "typical values"
  est.accommodation.elecUsage = '300'
  assert.equal(placeFromEstimate(emptyPlace(), est).autofilledFrom, 18) // usage isn't autofilled: still typical rent/rates
  est.accommodation.rentMax = '5800'
  assert.equal(placeFromEstimate(emptyPlace(), est).autofilledFrom, null) // rent changed: user's own
})

test('AutoFill keeps people sharing; changing only people is not "own numbers"', async () => {
  const { shouldShare, applyCommunityToAccommodation } = await import('../src/lib/compare.js')
  const { emptyEstimate } = await import('../src/lib/calc.js')
  const entry = { name: 'Lanna Dorm', entries: 5, rentMin: 4500, rentMax: 6000, people: 2,
    elecRate: 8, elecUsageMin: 180, elecUsageMax: 300, waterRate: 18, waterUsageMin: 9, waterUsageMax: 14, sample: false }
  const p = applyCommunity({ ...emptyPlace(), people: '3', suggestion: entry }, entry)
  assert.equal(p.people, '3'); assert.equal(p.suggestion, null)
  assert.equal(p.rentType, 'range'); assert.equal(p.rentMin, '4500'); assert.equal(p.rentMax, '6000')
  assert.deepEqual(p.elec, { rate: '8', usage: '', usageMin: '', usageMax: '' }) // usage is never autofilled
  assert.equal(shouldShare({ ...p, elec: { ...p.elec, usageMin: '150', usageMax: '200' } }), false) // usage alone isn't a change
  assert.equal(shouldShare({ ...p, people: '1' }), false)
  assert.equal(shouldShare({ ...p, rentMax: '5800' }), true)
  const acc = applyCommunityToAccommodation({ ...emptyEstimate().accommodation, people: '1' }, entry)
  assert.equal(acc.people, '1'); assert.equal(acc.elecUsage, ''); assert.equal(acc.suggestion, null)
})

test('single usage value in Comparison; range from the calculator carries over', async () => {
  const { usageOf, placeFromEstimate } = await import('../src/lib/compare.js')
  const { emptyEstimate } = await import('../src/lib/calc.js')
  const single = place({ usageType: 'single', elec: { rate: '8', usage: '250' }, water: { rate: '18', usage: '12' } })
  assert.deepEqual(usageOf(single, 'elec'), ['250', '250'])
  assert.deepEqual(placeCost(single).parts.utilities, { min: 1108, typ: 1108, max: 1108 }) // (2000 + 216) / 2
  assert.equal(validatePlace(place({ usageType: 'single', elec: { rate: '8', usage: '' } }))['elec.usage'], 'Enter your usage.')
  assert.deepEqual(usageOf(place({ elec: { rate: '8', usageMin: '1', usageMax: '2' } }), 'elec'), ['1', '2']) // older places = range
  const est = emptyEstimate()
  Object.assign(est.accommodation, { name: 'R', rent: '5000', usageType: 'range', elecRate: '8', elecUsageMin: '200', elecUsageMax: '300', waterRate: '18', waterUsageMin: '10', waterUsageMax: '14' })
  const p = placeFromEstimate(emptyPlace(), est)
  assert.equal(p.usageType, 'range'); assert.deepEqual(usageOf(p, 'elec'), ['200', '300']); assert.deepEqual(usageOf(p, 'water'), ['10', '14'])
})
