import { useState } from 'react'
import { CheckCircle2, Egg, Plus, Trash2, X } from 'lucide-react'
import type { BreedingCycleRecord } from '../../../../types/healthBreeding'
import type { AdminAnimalRecord } from '../../../../types/animal'
import { registerCycleHatchlings } from '../../../../services/healthBreedingService'

interface HatchlingDraftRow {
  key: string
  name: string
  sex: 'Male' | 'Female' | 'Unknown'
  morph: string
  weightKg: string
  lengthCm: string
}

interface RegisterHatchlingsModalProps {
  cycle: BreedingCycleRecord
  enclosures: Array<{ id: string; name: string; facilityId: string }>
  onClose: () => void
  onRegistered: (
    hatchlings: AdminAnimalRecord[],
    cycle: BreedingCycleRecord,
  ) => Promise<void>
}

function getTodayISO(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export default function RegisterHatchlingsModal({
  cycle,
  enclosures,
  onClose,
  onRegistered,
}: RegisterHatchlingsModalProps) {
  const [todayIso] = useState(() => getTodayISO())
  const remainingSlots = Math.max(
    0,
    (cycle.hatchedCount ?? 0) - cycle.registeredHatchlingIds.length,
  )

  const [hatchDate, setHatchDate] = useState(cycle.actualHatchDate || todayIso)
  const [enclosureId, setEnclosureId] = useState<string>(cycle.enclosureId || '')
  const [rows, setRows] = useState<HatchlingDraftRow[]>(() => {
    const initialCount = Math.max(1, Math.min(remainingSlots, 12))
    return Array.from({ length: initialCount }, (_, idx) => ({
      key: `hatch-${idx + 1}`,
      name: `${cycle.species.split(' ')[0]} Hatchling ${cycle.registeredHatchlingIds.length + idx + 1}`,
      sex: 'Unknown',
      morph: 'Normal',
      weightKg: '0.04',
      lengthCm: '14',
    }))
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleAddRow = () => {
    if (rows.length >= remainingSlots) return
    setRows((prev) => [
      ...prev,
      {
        key: `hatch-${prev.length + 1}-${Date.now()}`,
        name: `${cycle.species.split(' ')[0]} Hatchling ${cycle.registeredHatchlingIds.length + prev.length + 1}`,
        sex: 'Unknown',
        morph: 'Normal',
        weightKg: '0.04',
        lengthCm: '14',
      },
    ])
  }

  const handleRemoveRow = (key: string) => {
    if (rows.length <= 1) return
    setRows((prev) => prev.filter((r) => r.key !== key))
  }

  const handleUpdateRow = (
    key: string,
    field: keyof Omit<HatchlingDraftRow, 'key'>,
    value: string,
  ) => {
    setRows((prev) =>
      prev.map((row) => (row.key === key ? { ...row, [field]: value } : row)),
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (remainingSlots <= 0) {
      setError('All hatched offspring from this cycle have already been registered.')
      return
    }
    if (hatchDate > todayIso) {
      setError('Hatch date cannot be in the future.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      const res = await registerCycleHatchlings(cycle.id, {
        hatchDate,
        enclosureId: enclosureId || null,
        entries: rows.map((row) => ({
          name: row.name.trim(),
          sex: row.sex,
          morph: row.morph.trim() || 'Normal',
          weightKg: row.weightKg.trim() ? Number(row.weightKg) : null,
          lengthCm: row.lengthCm.trim() ? Number(row.lengthCm) : null,
        })),
      })
      await onRegistered(res.hatchlings, res.cycle)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register hatchlings.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-stone-950/45 backdrop-blur-[1px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="register-hatchlings-title"
        className="relative z-10 w-full max-w-2xl max-h-[90vh] flex flex-col bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
              <Egg className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="register-hatchlings-title"
                className="font-sora text-base font-extrabold text-stone-900 truncate"
              >
                Register Hatchlings · {cycle.id}
              </h2>
              <p className="text-xs text-stone-500 truncate">
                Each hatched offspring receives its own animal record linked to parents{' '}
                <span className="font-semibold text-stone-700">
                  {cycle.maleId} × {cycle.femaleId}
                </span>
                .
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close register hatchlings modal"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-5 space-y-4 overflow-y-auto">
            <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-bold text-[#15803D]">Parent Lineage:</span>{' '}
                <span className="font-semibold text-stone-800">
                  ♂ {cycle.maleId} × ♀ {cycle.femaleId}
                </span>{' '}
                <span className="text-stone-500">({cycle.species})</span>
              </div>
              <div className="font-semibold text-stone-700">
                Hatched: <span className="text-stone-900 font-bold">{cycle.hatchedCount ?? 0}</span>{' '}
                · Unregistered slots:{' '}
                <span className="text-[#15803D] font-bold">{remainingSlots}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-800 mb-1">
                  Actual Hatch Date *
                </label>
                <input
                  type="date"
                  max={todayIso}
                  value={hatchDate}
                  onChange={(e) => setHatchDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-800 mb-1">
                  Nursery / Initial Enclosure
                </label>
                <select
                  value={enclosureId}
                  onChange={(e) => setEnclosureId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                >
                  <option value="">Unassigned</option>
                  {enclosures.map((enc) => (
                    <option key={enc.id} value={enc.id}>
                      {enc.id} · {enc.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-stone-800">
                  Individual Offspring Records ({rows.length} of {remainingSlots})
                </h3>
                {rows.length < remainingSlots && (
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DCFCE7] text-[#15803D] text-xs font-bold hover:bg-[#DCFCE7]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Entry</span>
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {rows.map((row, idx) => (
                  <div
                    key={row.key}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 rounded-xl border border-stone-200 bg-stone-50/70 items-center"
                  >
                    <div className="sm:col-span-4">
                      <label className="block text-[10px] font-semibold text-stone-500 mb-0.5">
                        #{idx + 1} Name / Label
                      </label>
                      <input
                        type="text"
                        value={row.name}
                        onChange={(e) => handleUpdateRow(row.key, 'name', e.target.value)}
                        placeholder={`Hatchling ${idx + 1}`}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-xs focus:outline-none focus:border-[#15803D]"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[10px] font-semibold text-stone-500 mb-0.5">
                        Sex
                      </label>
                      <select
                        value={row.sex}
                        onChange={(e) => handleUpdateRow(row.key, 'sex', e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg border border-stone-200 bg-white text-xs focus:outline-none focus:border-[#15803D]"
                      >
                        <option value="Unknown">Unknown (—)</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-semibold text-stone-500 mb-0.5">
                        Weight (kg)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={row.weightKg}
                        onChange={(e) => handleUpdateRow(row.key, 'weightKg', e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg border border-stone-200 bg-white text-xs focus:outline-none focus:border-[#15803D]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-semibold text-stone-500 mb-0.5">
                        Length (cm)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={row.lengthCm}
                        onChange={(e) => handleUpdateRow(row.key, 'lengthCm', e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg border border-stone-200 bg-white text-xs focus:outline-none focus:border-[#15803D]"
                      />
                    </div>

                    <div className="sm:col-span-1 flex justify-end sm:pt-4">
                      <button
                        type="button"
                        disabled={rows.length <= 1}
                        onClick={() => handleRemoveRow(row.key)}
                        aria-label={`Remove hatchling entry ${idx + 1}`}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {error && (
              <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {error}
              </p>
            )}
          </div>

          <div className="px-5 py-3.5 border-t border-stone-100 bg-stone-50/50 flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || remainingSlots <= 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {submitting
                  ? 'Registering...'
                  : `Register ${rows.length} Hatchling${rows.length === 1 ? '' : 's'}`}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
