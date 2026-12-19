import { useState } from 'react'
import { Pencil, X } from 'lucide-react'
import type {
  EnclosureCondition,
  EnclosureOperationalStatus,
  EnclosureType,
  EnrichedEnclosure,
  UpdateEnclosurePayload,
} from '../../../../types/enclosure'
import { validateEnclosureEdit } from '../../../../services/enclosureService'

const ENCLOSURE_TYPES: EnclosureType[] = [
  'Terrestrial',
  'Arboreal',
  'Aquatic',
  'Semi-Aquatic',
  'Aviary',
  'Mixed',
]

interface EditEnclosureModalProps {
  enclosure: EnrichedEnclosure
  onClose: () => void
  onSave: (enclosureId: string, updates: UpdateEnclosurePayload) => Promise<void>
}

export default function EditEnclosureModal({
  enclosure,
  onClose,
  onSave,
}: EditEnclosureModalProps) {
  const [name, setName] = useState(enclosure.name)
  const [enclosureType, setEnclosureType] = useState<EnclosureType>(enclosure.enclosureType)
  const [speciesInput, setSpeciesInput] = useState(enclosure.compatibleSpecies.join(', '))
  const [capacity, setCapacity] = useState(String(enclosure.capacity))
  const [environmentalRequirements, setEnvironmentalRequirements] = useState(
    enclosure.environmentalRequirements,
  )
  const [operationalStatus, setOperationalStatus] = useState<EnclosureOperationalStatus>(
    enclosure.operationalStatus,
  )
  const [condition, setCondition] = useState<EnclosureCondition>(enclosure.condition)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsedCapacity = Number(capacity)
    const parsedSpecies = speciesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const updates: UpdateEnclosurePayload = {
      name: name.trim(),
      enclosureType,
      compatibleSpecies: parsedSpecies,
      capacity: parsedCapacity,
      environmentalRequirements: environmentalRequirements.trim(),
      operationalStatus,
      condition,
    }

    const validationError = validateEnclosureEdit(enclosure.assignedCount, updates)
    if (validationError) {
      setError(validationError)
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      await onSave(enclosure.id, updates)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update enclosure.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl border border-stone-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#F0FDF4] text-[#15803D] flex items-center justify-center">
              <Pencil className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-sora text-base font-bold text-stone-900">
                Edit Enclosure · {enclosure.id}
              </h2>
              <p className="text-xs text-stone-500">
                Currently {enclosure.assignedCount}/{enclosure.capacity} animals assigned
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit enclosure modal"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Enclosure Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Enclosure Type
              </label>
              <select
                value={enclosureType}
                onChange={(e) => setEnclosureType(e.target.value as EnclosureType)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-[#15803D]"
              >
                {ENCLOSURE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Capacity Limit (Min {Math.max(1, enclosure.assignedCount)})
              </label>
              <input
                type="number"
                min={Math.max(1, enclosure.assignedCount)}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm tabular-nums focus:outline-none focus:border-[#15803D]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Compatible Species (comma-separated)
            </label>
            <input
              type="text"
              value={speciesInput}
              onChange={(e) => setSpeciesInput(e.target.value)}
              placeholder="e.g. Iguana, Green Iguana"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Environmental Requirements
            </label>
            <input
              type="text"
              value={environmentalRequirements}
              onChange={(e) => setEnvironmentalRequirements(e.target.value)}
              placeholder="e.g. 26–32°C | 60–80% RH"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Operational Status
              </label>
              <select
                value={operationalStatus}
                onChange={(e) =>
                  setOperationalStatus(e.target.value as EnclosureOperationalStatus)
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-[#15803D]"
              >
                <option value="Active">Active</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Enclosure Condition
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as EnclosureCondition)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-[#15803D]"
              >
                <option value="Good">Good</option>
                <option value="Needs Attention">Needs Attention</option>
                <option value="Requires Repair">Requires Repair</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Enclosure'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
