import { useId, useState } from 'react'

// Text input for the auth forms, with an optional show/hide toggle for passwords.
export default function AuthField({ label, type = 'text', value, onChange, error, hint, autoComplete, autoFocus }) {
  const id = useId()
  const [show, setShow] = useState(false)
  const isPassword = type === 'password'
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={'input' + (error ? ' has-error' : '')}>
        <input id={id} type={isPassword && show ? 'text' : type} value={value} autoComplete={autoComplete} autoFocus={autoFocus}
          onChange={(e) => onChange(e.target.value)} aria-invalid={error ? 'true' : undefined}
          aria-describedby={error || hint ? id + '-msg' : undefined} />
        {isPassword && (
          <button type="button" className="link-button plain" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {error && <p id={id + '-msg'} className="field-error">{error}</p>}
      {!error && hint && <p id={id + '-msg'} className="field-hint">{hint}</p>}
    </div>
  )
}
