import { useEffect, useRef, useState } from 'react'
import { AlertIcon, EditIcon } from './icons.jsx'

export function useEscape(onClose) {
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
}

// Yes / No question. danger=true makes the confirm button red.
export function ConfirmDialog({ title, children, confirmLabel, danger, onConfirm, onCancel }) {
  useEscape(onCancel)
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal card" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
        {danger && <span className="icon-circle tone-red"><AlertIcon size={22} /></span>}
        <h2 id="confirm-title">{title}</h2>
        <div className="muted">{children}</div>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel} autoFocus>Cancel</button>
          <button type="button" className={'btn ' + (danger ? 'btn-danger' : 'btn-primary')} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}

export function RenameDialog({ name, note, onSave, onCancel }) {
  const [n, setN] = useState(name)
  const [t, setT] = useState(note || '')
  const ref = useRef(null)
  useEscape(onCancel)
  useEffect(() => { ref.current?.select() }, [])
  const valid = n.trim().length > 0
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <form className="modal card" role="dialog" aria-modal="true" aria-labelledby="rename-title"
        onSubmit={(e) => { e.preventDefault(); if (valid) onSave({ name: n.trim(), note: t.trim() }) }}>
        <span className="icon-circle tone-blue"><EditIcon size={20} /></span>
        <h2 id="rename-title">Rename plan</h2>
        <div className="field">
          <label htmlFor="rn-name">Plan name</label>
          <div className="input"><input id="rn-name" ref={ref} value={n} maxLength={60} onChange={(e) => setN(e.target.value)} /></div>
        </div>
        <div className="field">
          <label htmlFor="rn-note">Note (optional)</label>
          <div className="input"><input id="rn-note" value={t} maxLength={120} onChange={(e) => setT(e.target.value)} /></div>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={!valid}>Save</button>
        </div>
      </form>
    </div>
  )
}
