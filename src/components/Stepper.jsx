import { CheckIcon } from './icons.jsx'

// Numbered steps. Steps before `current` show a check mark.
// canOpen(i) decides whether a step can be clicked.
export default function Stepper({ steps, current, onSelect, canOpen = () => true }) {
  return (
    <ol className="stepper card" aria-label="Progress">
      {steps.map((label, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'todo'
        return (
          <li key={label} className={'step ' + state}>
            <button type="button" disabled={!canOpen(i)} onClick={() => onSelect(i)}
              aria-current={state === 'current' ? 'step' : undefined}>
              <span className="step-dot">{state === 'done' ? <CheckIcon size={16} /> : i + 1}</span>
              <span className="step-label">{label}</span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
