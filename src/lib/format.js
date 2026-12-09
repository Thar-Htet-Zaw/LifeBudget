// Formats a number as Thai baht, e.g. 12950 -> "฿12,950"
export function formatBaht(amount) {
  return '฿' + Math.round(amount).toLocaleString('en-US')
}

// Short label for chart axes, e.g. 300000 -> "300K"
export function formatShort(amount) {
  if (amount >= 1_000_000) return +(amount / 1_000_000).toFixed(1) + 'M'
  if (amount >= 1_000) return +(amount / 1_000).toFixed(0) + 'K'
  return String(amount)
}
