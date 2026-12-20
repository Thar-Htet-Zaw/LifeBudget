import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Stepper from '../components/Stepper.jsx'
import { ArrowLeftIcon, ArrowRightIcon } from '../components/icons.jsx'
import AccommodationStep from './calculator/AccommodationStep.jsx'
import FoodStep from './calculator/FoodStep.jsx'
import TransportStep from './calculator/TransportStep.jsx'
import ReviewStep from './calculator/ReviewStep.jsx'
import SummaryPanel from './calculator/SummaryPanel.jsx'
import { analyze, STEP_VALIDATORS } from '../lib/calc.js'
import { loadEstimate, saveEstimate, loadStep, saveStep } from '../lib/storage.js'

const STEPS = [
  { label: 'Accommodation & Utilities', title: 'Accommodation & Utilities', sub: 'Your rent, plus the water and electricity bills for the room.', section: 'accommodation', Component: AccommodationStep, tip: 'Sharing a room splits both the rent and the bills.' },
  { label: 'Food', title: 'Food', sub: 'Choose the option that best matches your eating habits.', section: 'food', Component: FoodStep, tip: 'Choose one option. If you both cook and eat out, pick Mixed.' },
  { label: 'Transportation', title: 'Transportation', sub: 'How do you get around? You can pick more than one.', section: 'transport', Component: TransportStep, tip: 'Walking and your own bike count as ฿0. Turn on bike rental if you pay for one.' },
  { label: 'Review', title: 'Review', sub: 'Check everything before you see your results.', tip: 'Your answers are saved automatically in this browser.' },
]

const hasErrors = (e) => Object.keys(e).length > 0

export default function Calculator() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [est, setEst] = useState(loadEstimate)
  const [step, setStep] = useState(() => {
    const q = Number(params.get('step'))
    return Number.isInteger(q) && q >= 0 && q <= 3 && params.has('step') ? q : loadStep()
  })
  const [showErrors, setShowErrors] = useState([false, false, false])
  const topRef = useRef(null)

  useEffect(() => saveEstimate(est), [est])
  useEffect(() => saveStep(step), [step])

  const allErrors = STEP_VALIDATORS.map((v) => v(est))
  const stepValid = (i) => !hasErrors(allErrors[i])
  // A step can be opened if every step before it is valid.
  const canOpen = (i) => STEPS.slice(0, i).every((_, j) => stepValid(j))
  // Never stay on a step whose earlier steps became invalid.
  const current = canOpen(step) ? step : STEPS.findIndex((_, i) => !stepValid(i))

  const result = analyze(est)
  const s = STEPS[current]

  // Show full errors after "Next" was pressed; the over-30-days message always shows live.
  const errs = current < 3 ? allErrors[current] : {}
  const visible = showErrors[current] ? errs : errs.days ? { days: errs.days } : {}

  function set(path, value) {
    setEst((prev) => {
      const next = structuredClone(prev)
      const parts = path.split('.')
      let obj = next[s.section]
      for (const p of parts.slice(0, -1)) obj = obj[p]
      obj[parts.at(-1)] = value
      return next
    })
  }

  // Set several fields of the current section at once (used by accommodation suggestions).
  function patch(fields) {
    setEst((prev) => ({ ...prev, [s.section]: { ...prev[s.section], ...fields } }))
  }

  function goTo(i) {
    setStep(i)
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function next() {
    if (current === 3) return navigate('/calculator/results')
    if (hasErrors(errs)) {
      setShowErrors((v) => v.map((x, i) => (i === current ? true : x)))
      requestAnimationFrame(() => document.querySelector('.has-error input, .note-error')?.focus?.())
      return
    }
    goTo(current + 1)
  }

  // Categories appear in the summary once their step is valid.
  const shown = { accommodation: stepValid(0), utilities: stepValid(0), food: stepValid(1), transport: stepValid(2) }
  const blocked = current < 3 && errs.days

  return (
    <div className="page" ref={topRef}>
      <header>
        <h1 className="page-title">Expense Calculator</h1>
        <p className="muted">Answer a few steps to see your estimated living costs.</p>
      </header>
      <Stepper steps={STEPS.map((x) => x.label)} current={current} onSelect={goTo} canOpen={canOpen} />
      <p className="step-mobile-label">Step {current + 1} of 4 · {s.label}</p>
      <div className="calc-columns">
        <section className="card form-card">
          <div className="form-head">
            <h2>{s.title}</h2>
            <p className="muted">{s.sub}</p>
          </div>
          {s.Component
            ? <s.Component data={est[s.section]} set={set} patch={patch} errors={visible} />
            : <ReviewStep est={est} result={result} goTo={goTo} />}
          <div className="wizard-nav">
            {current > 0 && (
              <button type="button" className="btn btn-ghost" onClick={() => goTo(current - 1)}><ArrowLeftIcon size={18} /> Back</button>
            )}
            <span className="grow" />
            <button type="button" className="btn btn-primary" onClick={next} disabled={blocked} aria-disabled={blocked || undefined}>
              {current === 3 ? 'See Results' : 'Next'} <ArrowRightIcon size={18} />
            </button>
          </div>
        </section>
        <SummaryPanel step={current} totalSteps={4} result={result} shown={shown} tip={s.tip} />
      </div>
    </div>
  )
}
