import { useState } from 'react'
import { X } from 'lucide-react'
import type { EnclosureCondition } from '../../../../types/enclosure'
import { updateEnclosureStatus } from '../../../../services/enclosureService'

const CONDITION_OPTIONS: EnclosureCondition[] = [
  'Good',
  'Needs Attention',
  'Requires Repair',
]

interface UpdateEnclosureStatusModalProps {
  enclosureId: string
  currentCondition: EnclosureCondition
  onClose: () => void
  onUpdated: () => Promise<void> | void
}

export default function UpdateEnclosureStatusModal({
  enclosureId,
  currentCondition,
  onClose,
  onUpdated,
}: UpdateEnclosureStatusModalProps) {
  const [selectedCondition, setSelectedCondition] = useState<EnclosureCondition>(currentCondition)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await updateEnclosureStatus(enclosureId, {
        condition: selectedCondition,
        notes: notes.trim() || undefined,
        inspectedBy: 'Facility Admin',
      })
      await onUpdated()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update enclosure condition.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Update Enclosure Status"
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        className="fixed inset-0 bg-stone-950/45 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full sm:max-w-sm bg-white rounded-t-2xl sm:rounded-2xl border border-stone-200 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
          <h4 className="font-sora text-sm font-bold text-stone-900">
            Update Enclosure Status
          </h4>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close status popup"
            className="p-1 rounded-lg text-stone-400 hover:text-stone-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSave(e)} className="p-5 space-y-3.5">
          {error && (
            <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
              {error}
            </p>
          )}

          <div className="space-y-2">
            {CONDITION_OPTIONS.map((option) => (
              <label
                key={option}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border cursor-pointer transition-colors ${
                  selectedCondition === option
                    ? 'border-[#15803D] bg-[#F0FDF4]'
                    : 'border-stone-200 hover:bg-stone-50'
                }`}
              >
                <span className="text-xs font-semibold text-stone-900">{option}</span>
                <input
                  type="radio"
                  name="enclosure-condition"
                  value={option}
                  checked={selectedCondition === option}
                  onChange={() => setSelectedCondition(option)}
                  className="accent-[#15803D] w-4 h-4"
                />
              </label>
            ))}
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-stone-600 mb-1">
              Inspection Note (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Sensor calibrated, seals verified"
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
