import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ConfirmDialog, RenameDialog } from '../../components/Dialogs.jsx'
import { updatePlan, deletePlan, duplicatePlan, saveEstimate, saveComparison, setActivePlan, loadEstimate, loadComparison, loadSimulation, saveSimulation } from '../../lib/storage.js'

// Shared actions for a plan (used by the list and the single-plan view).
// Returns { open, rename, duplicate, remove, use, dialogs } — render `dialogs` once.
export default function usePlanActions(onChange = () => {}) {
  const navigate = useNavigate()
  const [dialog, setDialog] = useState(null)

  function hasCurrentWork(type) {
    if (type === 'simulation') return Boolean(loadSimulation())
    if (type === 'comparison') return loadComparison().places.some((p) => p.name)
    const est = loadEstimate()
    return Boolean(est.accommodation.rent || est.accommodation.rentMin || est.food.mode)
  }
  function load(plan) {
    if (plan.type === 'simulation') {
      saveSimulation(structuredClone(plan.estimate.scenario))
      setActivePlan(plan.id, plan.type)
      navigate('/simulation?tab=results')
    } else if (plan.type === 'comparison') {
      saveComparison({ places: structuredClone(plan.estimate.places), editingId: null })
      setActivePlan(plan.id, plan.type)
      navigate('/comparison/results')
    } else {
      saveEstimate(structuredClone(plan.estimate))
      setActivePlan(plan.id, plan.type)
      navigate('/calculator/results')
    }
  }
  const close = () => setDialog(null)

  const actions = {
    open: (plan) => navigate('/plans/view?id=' + encodeURIComponent(plan.id)),
    rename: (plan) => setDialog({ kind: 'rename', plan }),
    duplicate: (plan) => { duplicatePlan(plan.id); onChange() },
    remove: (plan) => setDialog({ kind: 'delete', plan }),
    use: (plan) => (hasCurrentWork(plan.type) ? setDialog({ kind: 'use', plan }) : load(plan)),
  }

  let dialogs = null
  if (dialog?.kind === 'rename') {
    dialogs = <RenameDialog name={dialog.plan.name} note={dialog.plan.note}
      onCancel={close} onSave={(patch) => { updatePlan(dialog.plan.id, patch); close(); onChange() }} />
  } else if (dialog?.kind === 'delete') {
    dialogs = (
      <ConfirmDialog danger title={`Delete “${dialog.plan.name}”?`} confirmLabel="Delete" onCancel={close}
        onConfirm={() => { deletePlan(dialog.plan.id); close(); onChange('deleted') }}>
        This plan will be removed. This cannot be undone.
      </ConfirmDialog>
    )
  } else if (dialog?.kind === 'use') {
    const what = { comparison: 'comparison', simulation: 'simulation' }[dialog.plan.type] || 'expense estimate'
    dialogs = (
      <ConfirmDialog title={`Replace your current ${what}?`} confirmLabel="Use this plan" onCancel={close}
        onConfirm={() => { close(); load(dialog.plan) }}>
        Your current {what} will be replaced by “{dialog.plan.name}”. Other saved plans are not affected.
        If you want to keep the current one, cancel and save it as a plan first.
      </ConfirmDialog>
    )
  }
  return { ...actions, dialogs }
}
