import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from './AuthLayout.jsx'
import AuthField from './AuthField.jsx'
import { Note } from '../../components/forms.jsx'
import { supabase } from '../../lib/supabase.js'
import { authMessage } from '../../auth/AuthProvider.jsx'
import { emailOk } from './validate.js'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [failure, setFailure] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    if (!emailOk(email)) return setError('Please enter a valid email address.')
    setError(''); setFailure(''); setBusy(true)
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin + '/reset-password' })
    setBusy(false)
    if (err) return setFailure(authMessage(err))
    setSent(true)
  }

  if (sent) {
    return (
      <AuthLayout title="Check your email" subtitle={`If an account exists for ${email.trim()}, a reset link is on its way. The link works for a limited time.`}>
        <div className="auth-form">
          <button type="button" className="btn btn-ghost full" onClick={() => setSent(false)}>Use a different email</button>
          <p className="auth-switch"><Link to="/login" className="link-button">Back to log in</Link></p>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Forgot your password?" subtitle="Enter your email and we will send you a link to choose a new one.">
      <form className="auth-form" onSubmit={submit} noValidate>
        {failure && <Note kind="error">{failure}</Note>}
        <AuthField label="Email" type="email" value={email} onChange={setEmail} error={error} autoComplete="email" autoFocus />
        <button type="submit" className="btn btn-primary full" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
        <p className="auth-switch"><Link to="/login" className="link-button">Back to log in</Link></p>
      </form>
    </AuthLayout>
  )
}
