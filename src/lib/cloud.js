// Everything that talks to Supabase (except sign-in itself, see auth/AuthProvider.jsx).
import { supabase } from './supabase.js'
import { setSyncer, replaceLocal, snapshot } from './storage.js'
import { rentRange, usageOf, placeFromAccommodation, shouldShare } from './compare.js'

// ---------- Profile ----------
export async function loadProfile(userId) {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) throw error
  return data
}
export async function updateProfile(userId, patch) {
  const { data, error } = await supabase.from('profiles')
    .update({ ...patch, updated_at: new Date().toISOString() }).eq('id', userId).select().single()
  if (error) throw error
  return data
}

// ---------- Pull: account data → this browser ----------
const toPlan = (r) => ({ id: r.id, name: r.name, note: r.note, type: r.type, estimate: r.data, createdAt: r.created_at, updatedAt: r.updated_at })

export async function pullAll(userId) {
  const [e, c, p] = await Promise.all([
    supabase.from('estimates').select('data').eq('user_id', userId).maybeSingle(),
    supabase.from('comparisons').select('data').eq('user_id', userId).maybeSingle(),
    supabase.from('plans').select('*').eq('user_id', userId).order('updated_at', { ascending: false }),
  ])
  for (const r of [e, c, p]) if (r.error) throw r.error
  replaceLocal({ estimate: e.data?.data ?? null, comparison: c.data?.data ?? null, plans: (p.data || []).map(toPlan) }, userId)
}

// ---------- Push: this browser → account ----------
async function pushEstimate(userId, est) {
  const { error } = await supabase.from('estimates').upsert({ user_id: userId, data: est, updated_at: new Date().toISOString() })
  if (error) throw error
}
async function pushComparison(userId, cmp) {
  const { error } = await supabase.from('comparisons').upsert({ user_id: userId, data: cmp, updated_at: new Date().toISOString() })
  if (error) throw error
}
async function pushPlan(userId, plan) {
  const { error } = await supabase.from('plans').upsert({
    id: plan.id, user_id: userId, name: plan.name, note: plan.note || '', type: plan.type,
    data: plan.estimate, created_at: plan.createdAt || new Date().toISOString(), updated_at: plan.updatedAt || new Date().toISOString(),
  })
  if (error) throw error
}

async function removePlan(userId, id) {
  const { error } = await supabase.from('plans').delete().eq('id', id).eq('user_id', userId)
  if (error) throw error
}

// Copy a guest's browser data into the account (the "Import" choice).
export async function importLocal(userId) {
  const s = snapshot()
  if (s.estimate) await pushEstimate(userId, s.estimate)
  if (s.comparison) await pushComparison(userId, s.comparison)
  for (const plan of s.plans) await pushPlan(userId, plan)
}

// Changes not yet confirmed by the server are listed here, so they survive
// a reload or a closed tab and are sent before the account's data is loaded again.
const PENDING = 'lifebudget.pending'
const readPending = () => { try { return JSON.parse(localStorage.getItem(PENDING)) || {} } catch { return {} } }
const writePending = (p) => { try { localStorage.setItem(PENDING, JSON.stringify(p)) } catch { /* ignore */ } }
const markPending = (kind, on) => { const p = readPending(); if (on) p[kind] = true; else delete p[kind]; writePending(p) }

// Send anything left over from last time (call before pullAll).
export async function flushPending(userId) {
  const p = readPending()
  if (!Object.keys(p).length) return
  const s = snapshot()
  if (p.estimate && s.estimate) await pushEstimate(userId, s.estimate)
  if (p.comparison && s.comparison) await pushComparison(userId, s.comparison)
  if (p.plans) for (const plan of s.plans) await pushPlan(userId, plan)
  for (const id of p.deletedPlans || []) await removePlan(userId, id)
  writePending({})
}
export const clearPending = () => writePending({})

// While logged in, every save in storage.js is copied to the cloud.
// Estimate and comparison change on every keystroke, so they wait 800 ms
// (and are sent at once if the page is being closed).
// onStatus('saving' | 'saved' | 'error') lets the UI show sync state.
export function startSync(userId, onStatus = () => {}) {
  const timers = {}
  const latest = {}
  const pushers = { estimate: pushEstimate, comparison: pushComparison }
  const run = (kind, fn) => {
    onStatus('saving')
    fn().then(() => { markPending(kind, false); onStatus('saved') }, () => onStatus('error'))
  }
  const sendNow = (kind) => { clearTimeout(timers[kind]); delete timers[kind]; run(kind, () => pushers[kind](userId, latest[kind])) }
  setSyncer((kind, payload) => {
    if (kind === 'plan') { markPending('plans', true); return run('plans', () => pushPlan(userId, payload)) }
    if (kind === 'planDelete') {
      // Remember the deletion until the server confirms it, so it is not lost on reload.
      const p = readPending(); writePending({ ...p, deletedPlans: [...new Set([...(p.deletedPlans || []), payload])] })
      onStatus('saving')
      return removePlan(userId, payload).then(() => {
        const q = readPending(); writePending({ ...q, deletedPlans: (q.deletedPlans || []).filter((x) => x !== payload) }); onStatus('saved')
      }, () => onStatus('error'))
    }
    markPending(kind, true)
    latest[kind] = payload
    clearTimeout(timers[kind])
    timers[kind] = setTimeout(() => sendNow(kind), 800)
  })
  const onHide = () => Object.keys(timers).forEach(sendNow)
  window.addEventListener('pagehide', onHide)
  return () => { Object.values(timers).forEach(clearTimeout); window.removeEventListener('pagehide', onHide); setSyncer(null) }
}

// ---------- Community data ----------
const num = (v) => { const x = Number(String(v ?? '').replace(/,/g, '')); return Number.isFinite(x) ? x : null }

// Share a finished accommodation anonymously (one entry per user per place name).
export async function shareCommunityPlace(place) {
  const [rentMin, rentMax] = rentRange(place)
  const row = {
    name: place.name.trim(),
    rent_min: num(rentMin), rent_max: num(rentMax), people: Math.max(1, Math.floor(num(place.people) || 1)),
    elec_rate: num(place.elec.rate), elec_usage_min: num(usageOf(place, 'elec')[0]), elec_usage_max: num(usageOf(place, 'elec')[1]),
    water_rate: num(place.water.rate), water_usage_min: num(usageOf(place, 'water')[0]), water_usage_max: num(usageOf(place, 'water')[1]),
  }
  const { error } = await supabase.from('community_places').upsert(row, { onConflict: 'contributor,name' })
  if (error) throw error
}

// Expense Calculator plans: share the named accommodation (if the user allowed it
// and it holds their own numbers). Never blocks saving.
export function shareEstimatePlace(est) {
  const place = placeFromAccommodation(est.accommodation)
  if (!shouldShare(place)) return
  shareCommunityPlace(place).catch(() => {})
}

export async function searchCommunityCloud(q) {
  const { data, error } = await supabase.rpc('search_community', { q })
  if (error) throw error
  return (data || []).map((r) => ({
    name: r.name, location: r.location || '', entries: Number(r.entries),
    rentMin: Math.round(r.rent_min), rentMax: Math.round(r.rent_max), people: r.people,
    elecRate: r.elec_rate ?? '', elecUsageMin: r.elec_usage_min ?? '', elecUsageMax: r.elec_usage_max ?? '',
    waterRate: r.water_rate ?? '', waterUsageMin: r.water_usage_min ?? '', waterUsageMax: r.water_usage_max ?? '',
    sample: false,
  }))
}

// ---------- Delete account (3-day grace period) ----------
export const requestDeletion = (userId) => updateProfile(userId, { deletion_requested_at: new Date().toISOString() })
export const cancelDeletion = (userId) => updateProfile(userId, { deletion_requested_at: null })
export const deletionDate = (requestedAt) => new Date(new Date(requestedAt).getTime() + 3 * 24 * 3600 * 1000)
