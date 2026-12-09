// Reusable form pieces used by the calculator (and later Comparison).
import { useId } from 'react'
import { InfoIcon, AlertIcon, CheckIcon } from './icons.jsx'

// Text box for numbers. Keeps what the user typed as a string.
export function NumberField({ label, value, onChange, suffix, hint, error, placeholder, integer = false }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={'input' + (error ? ' has-error' : '')}>
        <input
          id={id}
          inputMode={integer ? 'numeric' : 'decimal'}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ''))}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error || hint ? id + '-msg' : undefined}
        />
        {suffix && <span className="suffix">{suffix}</span>}
      </div>
      {error && error.trim() && <p id={id + '-msg'} className="field-error">{error}</p>}
      {!error && hint && <p id={id + '-msg'} className="field-hint">{hint}</p>}
    </div>
  )
}

export function TextField({ label, value, onChange, placeholder }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input"><input id={id} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /></div>
    </div>
  )
}

export function SelectField({ label, value, onChange, options }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input select">
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
    </div>
  )
}

// Two or more side-by-side choices (like the Figma segmented control).
export function Segmented({ label, options, value, onChange }) {
  return (
    <div className="field">
      {label && <span className="field-label">{label}</span>}
      <div className="segmented" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={value === o.value}
            className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Toggle({ checked, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label}
      className={'toggle' + (checked ? ' on' : '')} onClick={() => onChange(!checked)}>
      <span />
    </button>
  )
}

export function Row({ children }) {
  return <div className="form-row">{children}</div>
}

export function Note({ kind = 'info', children }) {
  const Icon = kind === 'error' ? AlertIcon : kind === 'ok' ? CheckIcon : InfoIcon
  return (
    <div className={'note note-' + kind} role={kind === 'error' ? 'alert' : undefined}>
      <Icon size={18} />
      <p>{children}</p>
    </div>
  )
}

export function Subtotal({ amount }) {
  return (
    <div className="subtotal"><span>Subtotal</span><strong>{amount}</strong></div>
  )
}
