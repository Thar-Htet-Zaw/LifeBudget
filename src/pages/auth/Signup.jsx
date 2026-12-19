import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from './AuthLayout.jsx'
import AuthField from './AuthField.jsx'
import GoogleButton from './GoogleButton.jsx'
import { Note } from '../../components/forms.jsx'
import { supabase } from '../../lib/supabase.js'
import { useAuth, authMessage } from '../../auth/AuthProvider.jsx'
import { emailOk, passwordProblem } from './validate.js'

export default function Signup() {
  const navigate = useNavigate()
  const { user, loading } = useAuth()
  useEffect(() => { if (!loading && user) navigate('/') }, [user, loading, navigate])
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState('')
  const [checkEmail, setCheckEmail] = useState(false)
  const [busy, setBusy] = useState(false)
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }))

  async function submit(e) {
    e.preventDefault()
    const errs = {}
    if (!form.name.trim()) errs.name = 'Please enter your name.'
    if (!emailOk(form.email)) errs.email = 'Please enter a valid email address.'
    const pw = passwordProblem(form.password)
    if (pw) errs.password = pw
    if (!errs.password && form.confirm !== form.password) errs.confirm = 'Passwords do not match.'
    setErrors(errs); setFailure('')
    if (Object.keys(errs).length) return
    setBusy(true)
    const { data, error } = await supabase.auth.signUp({
      email: form.email.trim(), password: form.password, options: { data: { full_name: form.name.trim() } },
    })
    setBusy(false)
    if (error) return setFailure(authMessage(error))
    if (!data.session) return setCheckEmail(true) // only if email confirmation is switched on in Supabase
    navigate('/')
  }

  if (checkEmail) {
    return (
      <AuthLayout title="Check your email" subtitle={`We sent a confirmation link to ${form.email.trim()}. Open it to finish creating your account.`}>
        <Link to="/login" className="btn btn-primary full">Go to log in</Link>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Create your account" subtitle="Save your estimates and plans and use them on any device.">
      <form className="auth-form" onSubmit={submit} noValidate>
        {failure && <Note kind="error">{failure}</Note>}
        <GoogleButton label="Sign up with Google" onError={setFailure} />
        <AuthField label="Full name" value={form.name} onChange={set('name')} error={errors.name} autoComplete="name" autoFocus />
        <AuthField label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} autoComplete="email" />
        <AuthField label="Password" type="password" value={form.password} onChange={set('password')} error={errors.password}
          hint="At least 8 characters, with a number." autoComplete="new-password" />
        <AuthField label="Confirm password" type="password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} autoComplete="new-password" />
        <button type="submit" className="btn btn-primary full" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        <details className="about-data">
          <summary>About your data</summary>
          <p>
            With an account, LifeBudget saves your name, email, profile and the estimates and plans you create, so you can
            open them on any device. Your password is stored encrypted and nobody on the team can see it. If you choose to
            share a place in Comparison, other students only see combined numbers, never your name. We don’t sell your
            data or show ads. You can delete your account any time in Settings.
          </p>
        </details>
        <p className="auth-switch">Already have an account? <Link to="/login" className="link-button">Log in</Link></p>
      </form>
    </AuthLayout>
  )
}
