import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from './AuthLayout.jsx'
import AuthField from './AuthField.jsx'
import { Note } from '../../components/forms.jsx'
import { supabase } from '../../lib/supabase.js'
import { useAuth, authMessage } from '../../auth/AuthProvider.jsx'
import { passwordProblem } from './validate.js'

// Opened from the link in the reset email (Supabase signs the user in for this).
export default function ResetPassword() {
  const navigate = useNavigate()
  const { user, loading, setRecovery } = useAuth()
  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  if (loading) return <AuthLayout title="Choose a new password"><p className="muted">Checking your link…</p></AuthLayout>
  if (!user && !done) {
    return (
      <AuthLayout title="This link has expired" subtitle="Password reset links work for a limited time. Please ask for a new one.">
        <Link to="/forgot-password" className="btn btn-primary full">Send a new link</Link>
      </AuthLayout>
    )
  }
  if (done) {
    return (
      <AuthLayout title="Password updated" subtitle="You can now use your new password to log in.">
        <button type="button" className="btn btn-primary full" onClick={() => navigate('/')}>Go to LifeBudget</button>
      </AuthLayout>
    )
  }

  async function submit(e) {
    e.preventDefault()
    const errs = {}
    const p = passwordProblem(pw)
    if (p) errs.pw = p
    else if (confirm !== pw) errs.confirm = 'Passwords do not match.'
    setErrors(errs); setFailure('')
    if (Object.keys(errs).length) return
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: pw })
    setBusy(false)
    if (error) return setFailure(authMessage(error))
    setRecovery(false)
    setDone(true)
  }

  return (
    <AuthLayout title="Choose a new password" subtitle="Your new password must be different from the old one.">
      <form className="auth-form" onSubmit={submit} noValidate>
        {failure && <Note kind="error">{failure}</Note>}
        <AuthField label="New password" type="password" value={pw} onChange={setPw} error={errors.pw} hint="At least 8 characters, with a number." autoComplete="new-password" autoFocus />
        <AuthField label="Confirm new password" type="password" value={confirm} onChange={setConfirm} error={errors.confirm} autoComplete="new-password" />
        <button type="submit" className="btn btn-primary full" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</button>
      </form>
    </AuthLayout>
  )
}
