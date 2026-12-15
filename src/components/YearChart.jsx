import { useEffect, useRef, useState } from 'react'
import { formatShort, formatBaht } from '../lib/format.js'

// Grouped bars per year: original (navy) vs with scenarios (blue).
export default function YearChart({ years }) {
  // Draw at the real width so labels keep a readable size on phones and desktops.
  const box = useRef(null)
  const [W, setW] = useState(720)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const measure = () => setW(Math.max(280, Math.round(el.clientWidth)))
    measure()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    ro?.observe(el)
    return () => ro?.disconnect()
  }, [])
  const H = W < 500 ? 220 : 280, L = 52, B = 30, T = 12
  const max = Math.max(...years.map((y) => Math.max(y.originalTotal, y.simulatedTotal)), 1)
  const power = Math.pow(10, Math.floor(Math.log10(max / 4)))
  const step = [1, 2, 2.5, 5, 10].map((x) => x * power).find((x) => x * 4 >= max)
  const top = step * 4, ph = H - B - T, slot = (W - L) / years.length, bw = Math.min(34, slot / 3)
  const y = (v) => T + ph - (v / top) * ph
  return (
    <div ref={box} className="year-chart-box">
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="year-chart" role="img" aria-label="Yearly cost, original and with scenarios">
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <line x1={L} x2={W} y1={y(i * step)} y2={y(i * step)} stroke="#e8eefa" />
          <text x={L - 8} y={y(i * step) + 4} textAnchor="end" className="axis">{formatShort(i * step)}</text>
        </g>
      ))}
      {years.map((yr, i) => {
        const cx = L + slot * i + slot / 2
        return (
          <g key={yr.year}>
            <rect x={cx - bw - 2} y={y(yr.originalTotal)} width={bw} height={T + ph - y(yr.originalTotal)} rx="4" fill="#14264F"><title>{`Year ${yr.year} original: ${formatBaht(yr.originalTotal)}`}</title></rect>
            <rect x={cx + 2} y={y(yr.simulatedTotal)} width={bw} height={T + ph - y(yr.simulatedTotal)} rx="4" fill="#3B6FE0"><title>{`Year ${yr.year} with scenarios: ${formatBaht(yr.simulatedTotal)}`}</title></rect>
            <text x={cx} y={H - 10} textAnchor="middle" className="axis">Year {yr.year}</text>
          </g>
        )
      })}
    </svg>
    </div>
  )
}
