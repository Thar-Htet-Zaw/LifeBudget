import { useEffect, useRef, useState } from 'react'
import { formatBaht } from './format.js'

// "Show values" on charts: one setting for every chart, remembered on this device.
const KEY = 'lifebudget.showValues'
const EVENT = 'lifebudget:showValues'
const PHONE = '(max-width: 640px)'

function read() {
  try { return localStorage.getItem(KEY) === '1' } catch { return false }
}

export function setShowValues(on) {
  try { localStorage.setItem(KEY, on ? '1' : '0') } catch { /* storage may be blocked */ }
  window.dispatchEvent(new Event(EVENT))
}

// Every chart and switch on the page uses this, so turning one on turns all on.
export function useShowValues() {
  const [on, setOn] = useState(read)
  useEffect(() => {
    const sync = () => setOn(read())
    window.addEventListener(EVENT, sync)
    window.addEventListener('storage', sync)
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener('storage', sync) }
  }, [])
  return [on, setShowValues]
}

export function useIsPhone() {
  const query = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(PHONE) : null
  const [phone, setPhone] = useState(query ? query.matches : false)
  useEffect(() => {
    if (!query) return
    const change = () => setPhone(query.matches)
    query.addEventListener?.('change', change)
    return () => query.removeEventListener?.('change', change)
  }, [])
  return phone
}

// Short on phones (฿141.2K), full on bigger screens (฿141,192).
export function shortBaht(amount) {
  const a = Math.round(amount)
  const abs = Math.abs(a)
  const sign = a < 0 ? '−' : ''
  if (abs >= 1_000_000) return sign + '฿' + +(abs / 1_000_000).toFixed(2) + 'M'
  if (abs >= 1_000) return sign + '฿' + +(abs / 1_000).toFixed(1) + 'K'
  return sign + '฿' + abs
}

export function valueLabel(amount, phone) {
  return phone ? shortBaht(amount) : formatBaht(Math.round(amount))
}

// Rough text width in px for SVG labels (digits and ฿ are about 0.6 em).
export function textWidth(text, fontSize) {
  return text.length * fontSize * 0.6
}

// Measures an element's width so SVG charts can draw at real size (readable text on any screen).
export function useWidth(initial = 600) {
  const ref = useRef(null)
  const [width, setWidth] = useState(initial)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setWidth(Math.max(240, Math.round(el.clientWidth)))
    measure()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    ro?.observe(el)
    return () => ro?.disconnect()
  }, [])
  return [ref, width]
}
