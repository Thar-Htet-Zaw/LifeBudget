import { useEffect, useRef, useState } from 'react'
import { DotsIcon, FileIcon, EditIcon, CopyIcon, TrashIcon } from '../../components/icons.jsx'

// The "⋯" menu on a plan card.
export default function PlanMenu({ plan, actions }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  const item = (label, Icon, fn, danger) => (
    <button type="button" role="menuitem" className={danger ? 'danger' : ''} onClick={() => { setOpen(false); fn(plan) }}><Icon size={18} /> {label}</button>
  )
  return (
    <div className="plan-menu" ref={ref}>
      <button type="button" className="icon-btn" aria-label={`More actions for ${plan.name}`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <DotsIcon size={20} />
      </button>
      {open && (
        <div className="menu" role="menu">
          {item('Open', FileIcon, actions.open)}
          {item('Rename', EditIcon, actions.rename)}
          {item('Duplicate', CopyIcon, actions.duplicate)}
          {item('Delete', TrashIcon, actions.remove, true)}
        </div>
      )}
    </div>
  )
}
