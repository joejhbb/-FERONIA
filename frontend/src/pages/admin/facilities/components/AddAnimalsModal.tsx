import { useMemo, useRef, useState } from 'react'
import { AlertCircle, Box, Check, PawPrint, Search, X } from 'lucide-react'
import type { FacilityAnimalRecord } from '../../../../types/animal'
import type { EnrichedEnclosure } from '../../../../types/enclosure'
import {
  assignAnimalsToEnclosure,
  getEligibleAnimalsForEnclosure,
  validateAnimalAssignment,
} from '../../../../services/animalAssignmentService'

interface AddAnimalsModalProps {
  enclosure: EnrichedEnclosure
  animals: FacilityAnimalRecord[]
  onClose: () => void
  onAssigned: () => Promise<void> | void
}

function AnimalRowThumb({ image, alt }: { image: string; alt: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const imgFailed = !image || failedSrc === image

  if (imgFailed) {
    return (
      <div className="w-12 h-8 rounded-lg bg-[#E8F8EA] border border-[#DCFCE7] flex items-center justify-center text-[#0E8F1A] shrink-0">
        <PawPrint className="w-4 h-4" />
      </div>
    )
  }

  return (
    <img
      src={image}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(image)}
      className="w-12 h-8 rounded-lg object-cover border border-[#E5E7EB] bg-[#F7F9F7] shrink-0"
    />
  )
}

export default function AddAnimalsModal({
  enclosure,
  animals,
  onClose,
  onAssigned,
}: AddAnimalsModalProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const submittingRef = useRef(false)

  // Always compute actual live occupancy and remaining capacity from current non-archived animals
  const actualAssignedCount = useMemo(() => {
    if (animals.length === 0) return enclosure.assignedCount
    return animals.filter((a) => !a.archived && a.enclosureId === enclosure.id).length
  }, [animals, enclosure.assignedCount, enclosure.id])

  const actualAvailableSlots = Math.max(0, enclosure.capacity - actualAssignedCount)

  const liveEnclosure = useMemo<EnrichedEnclosure>(
    () => ({
      ...enclosure,
      assignedCount: actualAssignedCount,
      availableSlots: actualAvailableSlots,
    }),
    [enclosure, actualAssignedCount, actualAvailableSlots],
  )

  const eligibleAnimals = useMemo(
    () => getEligibleAnimalsForEnclosure(animals, liveEnclosure),
    [animals, liveEnclosure],
  )

  const filteredEligible = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return eligibleAnimals
    return eligibleAnimals.filter(
      (a) =>
        a.id.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.species.toLowerCase().includes(q),
    )
  }, [eligibleAnimals, searchQuery])

  const selectedAnimals = useMemo(
    () => eligibleAnimals.filter((a) => selectedIds.includes(a.id)),
    [eligibleAnimals, selectedIds],
  )

  const validation = useMemo(
    () => validateAnimalAssignment(liveEnclosure, selectedAnimals),
    [liveEnclosure, selectedAnimals],
  )

  const projectedOccupancy = Math.min(enclosure.capacity, actualAssignedCount + selectedAnimals.length)
  const remainingSlotsAfterSelection = Math.max(0, actualAvailableSlots - selectedAnimals.length)
  const isAtMaxCapacity = actualAvailableSlots === 0
  const reachedMaxSelection = actualAvailableSlots > 0 && selectedAnimals.length >= actualAvailableSlots

  const toggleSelection = (animalId: string) => {
    if (submittingRef.current) return
    setSubmitError(null)
    setSelectedIds((prev) => {
      if (prev.includes(animalId)) {
        return prev.filter((id) => id !== animalId)
      }
      if (actualAvailableSlots <= 0 || prev.length >= actualAvailableSlots) {
        return prev
      }
      return [...prev, animalId]
    })
  }

  const handleConfirm = async () => {
    if (
      submittingRef.current ||
      isAtMaxCapacity ||
      selectedAnimals.length === 0 ||
      selectedAnimals.length > actualAvailableSlots ||
      !validation.valid
    ) {
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    setSubmitError(null)
    try {
      const boundedIds = selectedAnimals.slice(0, actualAvailableSlots).map((a) => a.id)
      await assignAnimalsToEnclosure(enclosure.id, boundedIds)
      await onAssigned()
      onClose()
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to assign selected animals.')
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const canSubmit =
    !submitting &&
    !isAtMaxCapacity &&
    selectedAnimals.length > 0 &&
    selectedAnimals.length <= actualAvailableSlots &&
    validation.valid

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Add Animals to ${enclosure.id}`}
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        className="fixed inset-0 bg-stone-950/45 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full sm:max-w-[440px] bg-white rounded-t-2xl sm:rounded-2xl border border-[#E5E7EB] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-5 pt-4 pb-3 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#E8F8EA] text-[#0E8F1A] flex items-center justify-center shrink-0">
              <PawPrint className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[18px] sm:text-[19px] font-extrabold text-[#111827] leading-tight truncate">
                Add Animals
              </h2>
              <p className="text-[12.5px] font-medium text-[#4B5563] truncate mt-0.5">
                {enclosure.id} · {enclosure.name}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close add animals modal"
            className="p-1.5 rounded-lg text-[#111827] hover:bg-[#F3F4F6] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 pb-4 space-y-3 overflow-y-auto flex-1">
          {/* Capacity Indicator Bar */}
          <div className="rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div className="flex items-center justify-center gap-2 min-w-0">
              <Box className="w-4 h-4 text-[#0E8F1A] shrink-0" />
              <span className="text-[15px] font-extrabold text-[#111827] tabular-nums">
                {projectedOccupancy} / {enclosure.capacity}
              </span>
            </div>

            <div className="h-5 w-px bg-[#E5E7EB]" aria-hidden="true" />

            <div className="flex justify-center">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[12px] font-bold tabular-nums whitespace-nowrap ${
                  remainingSlotsAfterSelection > 0
                    ? 'bg-[#E8F8EA] text-[#0E8F1A]'
                    : 'bg-[#FEE2E2] text-[#DC2626]'
                }`}
              >
                {remainingSlotsAfterSelection}{' '}
                {remainingSlotsAfterSelection === 1 ? 'slot' : 'slots'} available
              </span>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#374151] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search animal ID or name..."
              aria-label="Search animal ID or name"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-[13px] text-[#111827] placeholder-[#6B7280] focus:outline-none focus:border-[#0E8F1A]"
            />
          </div>

          {/* Maximum capacity notice */}
          {(isAtMaxCapacity || reachedMaxSelection) && (
            <div
              role="status"
              className={`px-3 py-2 rounded-xl border flex items-center gap-2 text-[12px] font-semibold ${
                isAtMaxCapacity
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                  : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
              }`}
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Enclosure is at maximum capacity.</span>
            </div>
          )}

          {/* Compact Selectable Animal List */}
          <div className="border border-[#E5E7EB] rounded-xl divide-y divide-[#F3F4F6] max-h-[248px] overflow-y-auto bg-white">
            {filteredEligible.length === 0 ? (
              <div className="px-4 py-8 text-center text-[12px] text-[#6B7280]">
                {eligibleAnimals.length === 0
                  ? `No unassigned animals compatible with ${enclosure.compatibleSpecies.join(', ')} are available.`
                  : 'No compatible animals match your search.'}
              </div>
            ) : (
              filteredEligible.map((animal) => {
                const checked = selectedIds.includes(animal.id)
                const rowDisabled =
                  submitting ||
                  isAtMaxCapacity ||
                  (!checked && selectedAnimals.length >= actualAvailableSlots)

                return (
                  <label
                    key={animal.id}
                    title={`${animal.id} · ${animal.name} (${animal.species})`}
                    className={`flex items-center gap-3 px-3.5 py-2.5 transition-colors ${
                      rowDisabled
                        ? 'opacity-45 cursor-not-allowed bg-[#F9FAFB]'
                        : checked
                          ? 'bg-[#EEF9F0] cursor-pointer'
                          : 'hover:bg-[#F9FAFB] cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={rowDisabled}
                      onChange={() => toggleSelection(animal.id)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        checked
                          ? 'bg-[#0E8F1A] border-[#0E8F1A] text-white'
                          : 'border-[#D1D5DB] bg-white'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>

                    <AnimalRowThumb image={animal.image} alt={`${animal.id} ${animal.name}`} />

                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-extrabold text-[#111827] leading-tight truncate">
                        {animal.id}{' '}
                        <span className="font-medium text-[#374151]">· {animal.name}</span>
                      </p>
                      <p className="text-[11.5px] font-medium text-[#4B5563] leading-tight truncate mt-0.5">
                        {animal.sex !== 'Unknown' ? animal.sex : animal.species}
                      </p>
                    </div>
                  </label>
                )
              })
            )}
          </div>

          {(validation.error || submitError) && (
            <p className="text-[12px] font-semibold text-[#DC2626] text-center">
              {submitError ?? validation.error}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 pb-4 pt-2 flex items-center justify-end gap-2.5 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-[#D1D5DB] bg-white text-[13px] font-bold text-[#111827] hover:bg-[#F9FAFB] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => void handleConfirm()}
            className="px-5 py-2.5 rounded-xl bg-[#0B8E15] hover:bg-[#097511] text-white text-[13px] font-bold inline-flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            <Check className="w-4 h-4 stroke-[2.5] shrink-0" />
            <span>{submitting ? 'Adding...' : 'Add Selected'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
