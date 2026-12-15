// One-line summaries of saved plans for lists and cards.
import { analyze, isComplete } from './calc.js'
import { rankPlaces } from './compare.js'
import { formatBaht } from './format.js'

export const PLAN_TYPES = {
  expense: { label: 'Expense Plan', plural: 'Expense Plans', tone: 'blue' },
  comparison: { label: 'Comparison', plural: 'Comparisons', tone: 'green' },
  simulation: { label: 'Simulation', plural: 'Simulations', tone: 'purple' },
}

export function planSummary(plan) {
  if (plan.type === 'comparison') {
    const places = plan.estimate?.places || []
    if (places.length < 2) return { value: `${places.length} accommodation`, detail: '' }
    // "Use my estimate" values are stored with the plan, so the summary never changes later.
    const ranked = rankPlaces(places, plan.estimate?.estimates || {}, 'typ')
    const best = ranked[0], worst = ranked[ranked.length - 1]
    const saves = worst.cost.total.typ - best.cost.total.typ
    return { value: `Cheapest: ${best.place.name}`, detail: `${places.length} places · saves ${formatBaht(saves)} / month` }
  }
  if (plan.type === 'expense') {
    const est = plan.estimate
    if (!est || !isComplete(est)) return { value: 'Unfinished estimate', detail: '' }
    const r = analyze(est)
    return { value: `${formatBaht(r.total.typ)} / month`, detail: `${formatBaht(r.yearly)} / year` }
  }
  if (plan.type === 'simulation') {
    const s = plan.estimate?.summary
    if (!s) return { value: 'Simulation', detail: '' }
    const sign = s.difference >= 0 ? '+' : '−'
    return { value: `${sign}${formatBaht(Math.abs(s.difference))} over ${s.years} year${s.years > 1 ? 's' : ''}`, detail: `Based on ${plan.estimate.scenario?.base?.name || 'an estimate'}` }
  }
  return { value: '', detail: '' }
}

export const formatDate = (iso) => {
  try { return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) } catch { return '' }
}
