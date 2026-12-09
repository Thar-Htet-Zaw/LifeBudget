import { useEffect, useRef, useState } from 'react'
import { SaveIcon } from './icons.jsx'

// Modal asking for a plan name. Calls onSave({ name, note }).
export default function SavePlanDialog({ open, defaultName, onSave, onClose }) {
  const [name, setName] = useState(defaultName)
  const [note, setNote] = useState('')
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    setName(defaultName); setNote('')
    ref.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, defaultName, onClose])
  if (!open) return null
  const valid = name.trim().length > 0
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal card" role="dialog" aria-modal="true" aria-labelledby="save-title"
        onSubmit={(e) => { e.preventDefault(); if (valid) onSave({ name: name.trim(), note: note.trim() }) }}>
        <span className="icon-circle tone-blue"><SaveIcon size={22} /></span>
        <h2 id="save-title">Save as a plan</h2>
        <p className="muted">Give this estimate a name so you can find it in Saved Plans.</p>
        <div className="field">
          <label htmlFor="plan-name">Plan name</label>
          <div className="input"><input id="plan-name" ref={ref} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></div>
        </div>
        <div className="field">
          <label htmlFor="plan-note">Note (optional)</label>
          <div className="input"><input id="plan-note" value={note} maxLength={120} placeholder="e.g. Shared room near campus" onChange={(e) => setNote(e.target.value)} /></div>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={!valid}><SaveIcon size={18} /> Save Plan</button>
        </div>
      </form>
    </div>
  )
}
