import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider.jsx'
import { updateProfile, requestDeletion } from '../lib/cloud.js'
import { TextField, SelectField, Note } from '../components/forms.jsx'
import { initials } from '../components/TopBar.jsx'
import { TrashIcon, AlertIcon } from '../components/icons.jsx'

const STATUSES = [
  { value: '', label: 'Choose…' },
  { value: 'Undergraduate', label: 'Undergraduate' },
  { value: 'Postgraduate', label: 'Postgraduate' },
  { value: 'Exchange student', label: 'Exchange student' },
  { value: 'Other', label: 'Other' },
]

function DeleteDialog({ onCancel, onConfirm, busy, error }) {
  const [text, setText] = useState('')
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onCancel])
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <form className="modal card" role="alertdialog" aria-modal="true" aria-labelledby="del-title"
        onSubmit={(e) => { e.preventDefault(); if (text === 'DELETE') onConfirm() }}>
        <span className="icon-circle tone-red"><AlertIcon size={22} /></span>
        <h2 id="del-title">Delete your account?</h2>
        <p className="muted">Your account, profile and saved plans will be permanently deleted after <strong>3 days</strong>. Until then you can log in and restore it.</p>
        <div className="field">
          <label htmlFor="del-confirm">Type DELETE to confirm</label>
          <div className="input"><input id="del-confirm" value={text} autoComplete="off" autoFocus onChange={(e) => setText(e.target.value)} /></div>
        </div>
        {error && <Note kind="error">{error}</Note>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn btn-danger" disabled={text !== 'DELETE' || busy}><TrashIcon size={18} /> Delete account</button>
        </div>
      </form>
    </div>
  )
}

export default function Settings() {
  const { cloudEnabled, user, profile, setProfile, loading, signOut } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ full_name: '', student_status: '', university: '' })
  const [status, setStatus] = useState(null) // 'saved' | 'error'
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [delError, setDelError] = useState('')
  const [nameError, setNameError] = useState('')

  useEffect(() => {
    if (profile) setForm({ full_name: profile.full_name || '', student_status: profile.student_status || '', university: profile.university || '' })
  }, [profile])

  if (!cloudEnabled || loading || !user) {
    return (
      <div className="page">
        <h1 className="page-title">Settings</h1>
        <div className="card empty-card">
          {!cloudEnabled ? (
            <><p className="empty-title">Local mode</p><p className="muted">Accounts are switched off in this version, so everything is saved in this browser only.</p></>
          ) : loading ? <p className="muted">Loading…</p> : (
            <>
              <p className="empty-title">Log in to manage your profile</p>
              <p className="muted">You are using LifeBudget as a guest: your data is saved in this browser only. Create a free account to keep it safe and use it on any device.</p>
              <div className="empty-actions"><Link to="/signup" className="btn btn-primary">Sign up</Link><Link to="/login" className="btn btn-ghost">Log in</Link></div>
            </>
          )}
        </div>
      </div>
    )
  }

  const set = (k) => (v) => { setForm((f) => ({ ...f, [k]: v })); setStatus(null) }

  async function save(e) {
    e.preventDefault()
    if (!form.full_name.trim()) { setNameError('Please enter your name.'); return }
    setNameError(''); setBusy(true)
    try {
      setProfile(await updateProfile(user.id, { full_name: form.full_name.trim(), student_status: form.student_status, university: form.university.trim() }))
      setStatus('saved')
    } catch { setStatus('error') }
    setBusy(false)
  }

  async function confirmDelete() {
    setBusy(true); setDelError('')
    try {
      const p = await requestDeletion(user.id)
      await signOut()
      navigate('/login?deleted=' + encodeURIComponent(p.deletion_requested_at))
    } catch { setDelError('Could not delete your account right now. Please try again.'); setBusy(false) }
  }

  return (
    <div className="page settings-page">
      <header>
        <h1 className="page-title">Settings</h1>
        <p className="muted">Manage your profile and account.</p>
      </header>

      <form className="card settings-card" onSubmit={save} noValidate>
        <h2>Profile Information</h2>
        <div className="profile-row">
          <span className="avatar big">{initials(form.full_name, user.email)}</span>
          <span className="muted small">Profile photos are coming later.</span>
        </div>
        <div className="form-row">
          <div className="field">
            <TextField label="Full Name" value={form.full_name} onChange={set('full_name')} />
            {nameError && <p className="field-error">{nameError}</p>}
          </div>
          <div className="field">
            <label htmlFor="email-ro">Email</label>
            <div className="input readonly"><input id="email-ro" value={user.email} readOnly /></div>
          </div>
        </div>
        <div className="form-row">
          <SelectField label="Student Status" value={form.student_status} onChange={set('student_status')} options={STATUSES} />
          <TextField label="University (optional)" value={form.university} onChange={set('university')} placeholder="e.g. Assumption University" />
        </div>
        {status === 'saved' && <Note kind="ok">Profile saved.</Note>}
        {status === 'error' && <Note kind="error">Could not save your profile. Please try again.</Note>}
        <div className="wizard-nav"><span className="grow" /><button type="submit" className="btn btn-primary" disabled={busy}>Save Changes</button></div>
      </form>

      <section className="card settings-card">
        <h2>Data Management</h2>
        <div className="danger-row">
          <div className="grow">
            <strong className="bad">Delete Account</strong>
            <p className="muted small">Permanently remove your account and saved plans after a 3-day grace period.</p>
          </div>
          <button type="button" className="btn btn-danger-outline" onClick={() => setDeleting(true)}><TrashIcon size={18} /> Delete Account</button>
        </div>
      </section>

      {deleting && <DeleteDialog onCancel={() => setDeleting(false)} onConfirm={confirmDelete} busy={busy} error={delError} />}
    </div>
  )
}
