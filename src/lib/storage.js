// Browser storage ("local mode"). Later a Supabase adapter will offer the same
// functions so pages do not need to change.
import { emptyEstimate } from './calc.js'

const KEYS = { estimate: 'lifebudget.estimate', step: 'lifebudget.step', plans: 'lifebudget.plans' }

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
export const saveEstimate = (est) => write(KEYS.estimate, est)
export function clearEstimate() {
  try { window.localStorage.removeItem(KEYS.estimate); window.localStorage.removeItem(KEYS.step) } catch { /* ignore */ }
}
export const loadStep = () => { const s = read(KEYS.step, 0); return Number.isInteger(s) && s >= 0 && s <= 3 ? s : 0 }
export const saveStep = (s) => write(KEYS.step, s)

export const loadPlans = () => read(KEYS.plans, [])
export function savePlan({ name, note, type = 'expense', estimate }) {
  const plans = loadPlans()
  const plan = { id: Date.now().toString(36), name, note, type, estimate, updatedAt: new Date().toISOString() }
  write(KEYS.plans, [plan, ...plans])
  return plan
}

// ---------- Comparison ----------
const COMPARE_KEY = 'lifebudget.comparison'
export const loadComparison = () => {
  const c = read(COMPARE_KEY, null)
  if (!c || !Array.isArray(c.places)) return { places: [], editingId: null }
  // Older saves used a 'quick' preset mode, which was removed: treat it as a custom range.
  const fix = (cat) => (cat && cat.mode !== 'estimate' ? { mode: 'custom', min: cat.min ?? '', max: cat.max ?? '' } : cat)
  return { ...c, places: c.places.map((p) => ({ ...p, food: fix(p.food), transport: fix(p.transport) })) }
}
export const saveComparison = (c) => write(COMPARE_KEY, c)
