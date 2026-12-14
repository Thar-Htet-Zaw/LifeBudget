// The user's food and transport costs from the Expense Calculator,
// used by "Use my estimate" in Comparison. null when not finished.
import { loadEstimate } from './storage.js'
import { analyze, isComplete } from './calc.js'

export function myEstimates() {
  const est = loadEstimate()
  if (!isComplete(est)) return { food: null, transport: null, people: null }
  const r = analyze(est)
  return { food: r.monthly.food, transport: r.monthly.transport, people: est.accommodation.people }
}
