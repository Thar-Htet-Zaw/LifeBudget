export const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim())
export function passwordProblem(p) {
  if (p.length < 8) return 'Use at least 8 characters.'
  if (!/\d/.test(p)) return 'Include at least one number.'
  return null
}
