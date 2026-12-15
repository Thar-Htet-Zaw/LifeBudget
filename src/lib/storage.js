// Browser storage. Pages always read and write here (fast, works offline).
// When someone is logged in, cloud.js registers a "syncer" that copies every
// change to Supabase, and pulls the account's data into this storage on login.
import { emptyEstimate } from './calc.js'

const KEYS = { estimate: 'lifebudget.estimate', step: 'lifebudget.step', plans: 'lifebudget.plans', comparison: 'lifebudget.comparison', owner: 'lifebudget.owner', activePlan: 'lifebudget.activePlan', simulation: 'lifebudget.simulation' }

let syncer = null // (kind, payload) => void ; set by cloud.js while logged in
export function setSyncer(fn) { syncer = fn }
const sync = (kind, payload) => { try { syncer?.(kind, payload) } catch { /* never break the page */ } }

function read(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback // storage blocked or corrupted: behave as empty
  }
}
function write(key, value) {
  try { window.localStorage.setItem(key, JSON.stringify(value)) } catch { /* app still works, just cannot remember */ }
}

// Fill in any fields missing from older saved data.
function merge(base, saved) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return base
  const out = { ...base }
  for (const k of Object.keys(base)) {
    if (!(k in saved)) continue
    out[k] = base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) ? merge(base[k], saved[k]) : saved[k]
  }
  return out
}

export const loadEstimate = () => merge(emptyEstimate(), read(KEYS.estimate, null))
export const hasSavedEstimate = () => read(KEYS.estimate, null) !== null
export function saveEstimate(est) { write(KEYS.estimate, est); sync('estimate', est) }
export function clearEstimate() {
  try { window.localStorage.removeItem(KEYS.estimate); window.localStorage.removeItem(KEYS.step) } catch { /* ignore */ }
}
export const loadStep = () => { const s = read(KEYS.step, 0); return Number.isInteger(s) && s >= 0 && s <= 3 ? s : 0 }
export const saveStep = (s) => write(KEYS.step, s)

export const loadPlans = () => read(KEYS.plans, [])
export const getPlan = (id) => loadPlans().find((p) => p.id === id) || null
const newId = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2))
export function savePlan({ name, note, type = 'expense', estimate }) {
  const plans = loadPlans()
  const now = new Date().toISOString()
  const plan = { id: newId(), name, note, type, estimate, createdAt: now, updatedAt: now }
  write(KEYS.plans, [plan, ...plans])
  sync('plan', plan)
  return plan
}

export function updatePlan(id, patch) {
  let updated = null
  const plans = loadPlans().map((p) => (p.id === id ? (updated = { ...p, ...patch, updatedAt: new Date().toISOString() }) : p))
  if (!updated) return null
  write(KEYS.plans, plans)
  sync('plan', updated)
  return updated
}

export function duplicatePlan(id) {
  const p = getPlan(id)
  if (!p) return null
  return savePlan({ name: (p.name + ' (copy)').slice(0, 60), note: p.note, type: p.type, estimate: structuredClone(p.estimate) })
}

export function deletePlan(id) {
  write(KEYS.plans, loadPlans().filter((p) => p.id !== id))
  if (getActivePlan()?.id === id) clearActivePlan()
  sync('planDelete', id)
}

// The plan that was loaded with "Use this plan" (this device only), so Results can offer "Update".
export const getActivePlan = () => { const a = read(KEYS.activePlan, null); return a && getPlan(a.id) ? a : null }
export const setActivePlan = (id, type) => write(KEYS.activePlan, { id, type })
export function clearActivePlan() { try { window.localStorage.removeItem(KEYS.activePlan) } catch { /* ignore */ } }

// ---------- Comparison ----------
const COMPARE_KEY = KEYS.comparison
export const loadComparison = () => {
  const c = read(COMPARE_KEY, null)
  if (!c || !Array.isArray(c.places)) return { places: [], editingId: null }
  // Older saves used a 'quick' preset mode, which was removed: treat it as a custom range.
  const fix = (cat) => (cat && cat.mode !== 'estimate' ? { mode: 'custom', min: cat.min ?? '', max: cat.max ?? '' } : cat)
  return { ...c, places: c.places.map((p) => ({ ...p, food: fix(p.food), transport: fix(p.transport) })) }
}
export function saveComparison(c) { write(COMPARE_KEY, c); sync('comparison', c) }

// ---------- Account helpers (used by cloud.js) ----------
// "owner" = whose data is in this browser: a user id, or absent for a guest.
export const getOwner = () => read(KEYS.owner, null)
export const setOwner = (id) => write(KEYS.owner, id)

// True when a guest has entered something worth importing into a new account.
export function hasGuestData() {
  if (getOwner()) return false
  const est = read(KEYS.estimate, null), cmp = read(KEYS.comparison, null), plans = read(KEYS.plans, [])
  // The calculator saves an empty form as soon as it opens, so check for real answers.
  const a = est?.accommodation || {}
  const estHasAnswers = Boolean(a.rent || a.rentMin || a.rentMax || est?.food?.mode
    || Object.values(est?.transport || {}).some((m) => m && m.on))
  const cmpHasPlace = cmp && Array.isArray(cmp.places) && cmp.places.some((p) => p.name)
  return estHasAnswers || Boolean(cmpHasPlace) || plans.length > 0
}

// Everything in this browser, for importing into an account.
export const snapshot = () => ({ estimate: read(KEYS.estimate, null), comparison: read(KEYS.comparison, null), plans: read(KEYS.plans, []) })

// Replace this browser's data with the account's (no syncing back).
export function replaceLocal({ estimate, comparison, plans }, ownerId) {
  try {
    for (const k of [KEYS.estimate, KEYS.step, KEYS.comparison, KEYS.plans]) window.localStorage.removeItem(k)
  } catch { /* ignore */ }
  if (estimate) write(KEYS.estimate, estimate)
  if (comparison) write(KEYS.comparison, comparison)
  write(KEYS.plans, plans || [])
  if (ownerId) setOwner(ownerId)
}

export function clearLocal() {
  try { for (const k of [...Object.values(KEYS), 'lifebudget.pending']) window.localStorage.removeItem(k) } catch { /* ignore */ }
}

// ---------- Simulation (saved on this device; save as a plan to keep it in the account) ----------
export const loadSimulation = () => read(KEYS.simulation, null)
export const saveSimulation = (sc) => write(KEYS.simulation, sc)
