import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import AuthLayout from './AuthLayout.jsx'
import AuthField from './AuthField.jsx'
import GoogleButton from './GoogleButton.jsx'
import { Note } from '../../components/forms.jsx'
import { supabase } from '../../lib/supabase.js'
import { useAuth, authMessage } from '../../auth/AuthProvider.jsx'
import { emailOk } from './validate.js'

export default function Login() {
  const navigate = useNavigate()
  const { user, loading } = useAuth()
  useEffect(() => { if (!loading && user) navigate('/') }, [user, loading, navigate])
  const [params] = useSearchParams()
  const deletedAt = params.get('deleted')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const errs = {}
    if (!emailOk(email)) errs.email = 'Please enter a valid email address.'
    if (!password) errs.password = 'Please enter your password.'
    setErrors(errs); setFailure('')
    if (Object.keys(errs).length) return
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) return setFailure(authMessage(error))
    navigate('/')
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to see your saved plans and estimates.">
      <form className="auth-form" onSubmit={submit} noValidate>
        {deletedAt && !failure && (
          <Note>Your account will be deleted on {new Date(new Date(deletedAt).getTime() + 3 * 864e5).toLocaleDateString('en-GB', { dateStyle: 'medium' })}. Log in before then to restore it.</Note>
        )}
        {failure && <Note kind="error">{failure}</Note>}
        <GoogleButton label="Continue with Google" onError={setFailure} />
        <AuthField label="Email" type="email" value={email} onChange={setEmail} error={errors.email} autoComplete="email" autoFocus />
        <AuthField label="Password" type="password" value={password} onChange={setPassword} error={errors.password} autoComplete="current-password" />
        <Link to="/forgot-password" className="link-button align-end">Forgot password?</Link>
        <button type="submit" className="btn btn-primary full" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        <p className="auth-switch">Don't have an account? <Link to="/signup" className="link-button">Sign up</Link></p>
        <p className="auth-switch"><Link to="/" className="link-button">Continue as guest</Link></p>
      </form>
    </AuthLayout>
  )
}
