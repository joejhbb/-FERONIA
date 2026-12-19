import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowLeftRight,
  Building2,
  Check,
  ChevronDown,
  History,
  LayoutGrid,
  PawPrint,
  Tag,
  X,
} from 'lucide-react'
import type { AnimalMovementRecord, FacilityAnimalRecord } from '../../../../types/animal'
import type { EnrichedEnclosure } from '../../../../types/enclosure'
import type { EnrichedFacility } from '../../../../types/facility'
import {
  fetchAnimalMovements,
  getEligibleTransferEnclosures,
  moveAnimalsBetweenEnclosures,
  validateAnimalMovement,
} from '../../../../services/animalMovementService'
import { fetchEnclosuresByFacility, fetchFacilities } from '../../../../services/facilityService'

interface MoveAnimalModalProps {
  assignedAnimals: FacilityAnimalRecord[]
  currentEnclosure: EnrichedEnclosure
  facilities: EnrichedFacility[]
  allEnclosures: EnrichedEnclosure[]
  onClose: () => void
  onMoved: () => Promise<void> | void
}

const TRANSFER_REASONS = [
  'Habitat rotation',
  'Maintenance relocation',
  'Breeding pairing',
  'Medical observation',
  'Social grouping',
  'Other',
] as const

function formatMovementDate(raw: string): string {
  const datePart = raw.trim().split(/\s+/)[0]
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    const parsed = new Date(`${datePart}T12:00:00`)
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    }
  }
  return raw
}

function AnimalRowThumb({ image, alt }: { image: string; alt: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const imgFailed = !image || failedSrc === image

  if (imgFailed) {
    return (
      <div className="w-11 h-8 rounded-lg bg-[#E8F8EA] border border-[#DCFCE7] flex items-center justify-center text-[#0E8F1A] shrink-0">
        <PawPrint className="w-3.5 h-3.5" />
      </div>
    )
  }

  return (
    <img
      src={image}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(image)}
      className="w-11 h-8 rounded-lg object-cover border border-[#E5E7EB] bg-[#F7F9F7] shrink-0"
    />
  )
}

interface SelectOption {
  value: string
  label: string
}

function CompactSelect({
  ariaLabel,
  icon,
  value,
  placeholder,
  disabled = false,
  options,
  isOpen,
  onToggle,
  onClose,
  onChange,
  allowDeselect = false,
}: {
  ariaLabel: string
  icon: React.ReactNode
  value: string
  placeholder: string
  disabled?: boolean
  options: SelectOption[]
  isOpen: boolean
  onToggle: () => void
  onClose: () => void
  onChange: (next: string) => void
  allowDeselect?: boolean
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [menuStyle, setMenuStyle] = useState<{
    left: number
    width: number
    top?: number
    bottom?: number
  } | null>(null)

  useEffect(() => {
    if (!isOpen) return
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  const selectedOption = options.find((opt) => opt.value === value)

  const handleTriggerClick = () => {
    if (disabled) return
    if (!isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom
      const openUpward = spaceBelow < 185 && rect.top > 185
      setMenuStyle(
        openUpward
          ? { left: rect.left, width: rect.width, bottom: window.innerHeight - rect.top + 4 }
          : { left: rect.left, width: rect.width, top: rect.bottom + 4 },
      )
    }
    onToggle()
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        disabled={disabled}
        onClick={handleTriggerClick}
        className={`w-full flex items-center gap-2 pl-3 pr-2.5 py-2 rounded-xl border text-[13px] bg-white transition-colors text-left focus:outline-none disabled:bg-[#F9FAFB] disabled:text-[#6B7280] disabled:cursor-not-allowed ${
          isOpen
            ? 'border-[#0E8F1A] ring-1 ring-[#0E8F1A]/20'
            : 'border-[#E5E7EB] hover:border-[#D1D5DB]'
        }`}
      >
        <span className="shrink-0">{icon}</span>
        <span
          className={`flex-1 truncate ${
            selectedOption ? 'text-[#111827] font-medium' : 'text-[#4B5563]'
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#111827] shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && menuStyle && options.length > 0 && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          style={{
            position: 'fixed',
            left: menuStyle.left,
            width: menuStyle.width,
            top: menuStyle.top,
            bottom: menuStyle.bottom,
          }}
          className="z-[80] bg-white rounded-xl border border-[#E5E7EB] shadow-xl py-1 max-h-52 overflow-y-auto"
        >
          {options.map((opt) => {
            const selected = opt.value === value
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(selected && allowDeselect ? '' : opt.value)
                  onClose()
                }}
                className={`w-full px-3.5 py-2 text-left text-[13px] flex items-center justify-between gap-2 transition-colors ${
                  selected
                    ? 'bg-[#E8F8EA] text-[#0E8F1A] font-semibold'
                    : 'text-[#111827] hover:bg-[#F3F4F6]'
                }`}
              >
                <span className="leading-snug">{opt.label}</span>
                {selected && <Check className="w-3.5 h-3.5 text-[#0E8F1A] shrink-0" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function MoveAnimalModal({
  assignedAnimals,
  currentEnclosure,
  facilities,
  allEnclosures,
  onClose,
  onMoved,
}: MoveAnimalModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    assignedAnimals.length > 0 ? [assignedAnimals[0].id] : [],
  )
  const [liveFacilities, setLiveFacilities] = useState<EnrichedFacility[]>(facilities)
  const [selectedFacilityId, setSelectedFacilityId] = useState<string>('')
  const [loadedFacilityEnclosures, setLoadedFacilityEnclosures] = useState<EnrichedEnclosure[]>([])
  const [loadingEnclosures, setLoadingEnclosures] = useState(false)
  const [destinationEnclosureId, setDestinationEnclosureId] = useState<string>('')
  const [reasonChoice, setReasonChoice] = useState<string>('')
  const [customReason, setCustomReason] = useState<string>('')
  const [openDropdown, setOpenDropdown] = useState<'facility' | 'enclosure' | 'reason' | null>(null)
  const [movements, setMovements] = useState<AnimalMovementRecord[]>([])
  const [showAllMovements, setShowAllMovements] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submittingRef = useRef(false)

  // Dynamically load existing registered facilities and recent movements
  useEffect(() => {
    let active = true
    void fetchFacilities()
      .then((list) => {
        if (active && Array.isArray(list)) setLiveFacilities(list)
      })
      .catch(() => {
        // Retain initial facilities prop on transient failure
      })

    void fetchAnimalMovements()
      .then((list) => {
        if (active) setMovements(Array.isArray(list) ? list : [])
      })
      .catch(() => {
        if (active) setMovements([])
      })

    return () => {
      active = false
    }
  }, [])

  // Dynamically load enclosures belonging to the selected Destination Facility
  useEffect(() => {
    if (!selectedFacilityId) return
    let active = true

    void fetchEnclosuresByFacility(selectedFacilityId)
      .then((list) => {
        if (active) {
          setLoadedFacilityEnclosures(Array.isArray(list) ? list : [])
        }
      })
      .catch(() => {
        if (active) {
          setLoadedFacilityEnclosures(
            allEnclosures.filter((enc) => enc.facilityId === selectedFacilityId),
          )
        }
      })
      .finally(() => {
        if (active) setLoadingEnclosures(false)
      })

    return () => {
      active = false
    }
  }, [selectedFacilityId, allEnclosures])

  const selectedAnimals = useMemo(
    () => assignedAnimals.filter((a) => selectedIds.includes(a.id)),
    [assignedAnimals, selectedIds],
  )

  // Strictly filter enclosures: facility match, Active status, compatible with ALL selected animals,
  // at least 1 available slot, and sufficient remaining capacity for all selected animals.
  const eligibleEnclosures = useMemo(
    () =>
      getEligibleTransferEnclosures(loadedFacilityEnclosures, {
        selectedFacilityId,
        currentEnclosureId: currentEnclosure.id,
        selectedAnimals,
      }),
    [loadedFacilityEnclosures, selectedFacilityId, currentEnclosure.id, selectedAnimals],
  )

  const selectedDestination = useMemo(
    () => eligibleEnclosures.find((e) => e.id === destinationEnclosureId) ?? null,
    [eligibleEnclosures, destinationEnclosureId],
  )

  const effectiveDestinationId = selectedDestination ? selectedDestination.id : ''

  const noEligibleMessage =
    selectedAnimals.length > 1
      ? 'No available compatible enclosure for the selected animals.'
      : 'No available compatible enclosures.'

  const validationError = useMemo(() => {
    if (!selectedDestination || selectedAnimals.length === 0) return null
    for (const animal of selectedAnimals) {
      const err = validateAnimalMovement(animal, selectedDestination)
      if (err) return err
    }
    if (selectedAnimals.length > selectedDestination.availableSlots) {
      return `Selected ${selectedAnimals.length} animals exceed remaining capacity in ${selectedDestination.id} (${selectedDestination.availableSlots} slots available).`
    }
    return null
  }, [selectedAnimals, selectedDestination])

  const latestMovement = useMemo(() => {
    const selectedSet = new Set(selectedIds)
    const relevant = movements.filter(
      (m) =>
        selectedSet.has(m.animalId) ||
        m.fromEnclosureId === currentEnclosure.id ||
        m.toEnclosureId === currentEnclosure.id,
    )
    return relevant[0] ?? movements[0] ?? null
  }, [movements, selectedIds, currentEnclosure.id])

  const handleFacilityChange = (nextFacilityId: string) => {
    setSelectedFacilityId(nextFacilityId)
    setDestinationEnclosureId('')
    setError(null)
    if (nextFacilityId) {
      setLoadingEnclosures(true)
    } else {
      setLoadingEnclosures(false)
      setLoadedFacilityEnclosures([])
    }
  }

  const toggleAnimal = (animalId: string) => {
    if (submittingRef.current) return
    setError(null)
    setSelectedIds((prev) => {
      const nextIds = prev.includes(animalId)
        ? prev.filter((id) => id !== animalId)
        : [...prev, animalId]

      if (destinationEnclosureId) {
        const nextAnimals = assignedAnimals.filter((a) => nextIds.includes(a.id))
        const stillEligible = getEligibleTransferEnclosures(loadedFacilityEnclosures, {
          selectedFacilityId,
          currentEnclosureId: currentEnclosure.id,
          selectedAnimals: nextAnimals,
        }).some((enc) => enc.id === destinationEnclosureId)
        if (!stillEligible) {
          setDestinationEnclosureId('')
        }
      }

      return nextIds
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submittingRef.current) return

    if (selectedAnimals.length === 0) {
      setError('Select at least one animal to transfer.')
      return
    }
    if (!selectedFacilityId) {
      setError('Select a destination facility first.')
      return
    }
    if (!selectedDestination) {
      setError('Select an eligible destination enclosure.')
      return
    }
    if (validationError) {
      setError(validationError)
      return
    }

    const resolvedReason =
      reasonChoice === 'Other' ? customReason.trim() : reasonChoice.trim()

    submittingRef.current = true
    setSubmitting(true)
    setError(null)
    try {
      // Revalidate live server enclosure state before confirming transfer
      const freshEnclosures = await fetchEnclosuresByFacility(selectedFacilityId)
      setLoadedFacilityEnclosures(freshEnclosures)

      const freshDestination = freshEnclosures.find((enc) => enc.id === selectedDestination.id)
      if (!freshDestination || freshDestination.operationalStatus !== 'Active') {
        setDestinationEnclosureId('')
        setError('Selected enclosure is no longer Active or available for transfer.')
        return
      }
      for (const animal of selectedAnimals) {
        const freshErr = validateAnimalMovement(animal, freshDestination)
        if (freshErr) {
          setDestinationEnclosureId('')
          setError(freshErr)
          return
        }
      }
      if (selectedAnimals.length > freshDestination.availableSlots) {
        setDestinationEnclosureId('')
        setError(
          `Selected ${selectedAnimals.length} animals exceed remaining capacity in ${freshDestination.id} (${freshDestination.availableSlots} slots available).`,
        )
        return
      }

      await moveAnimalsBetweenEnclosures({
        animalIds: selectedAnimals.map((a) => a.id),
        destinationEnclosureId: freshDestination.id,
        reason: resolvedReason || undefined,
        movedBy: 'Facility Admin',
      })
      await onMoved()
      onClose()
    } catch (submitErr) {
      setError(submitErr instanceof Error ? submitErr.message : 'Unable to transfer animals.')
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const enclosurePlaceholder = !selectedFacilityId
    ? 'Select destination facility first.'
    : loadingEnclosures
      ? 'Loading available enclosures...'
      : eligibleEnclosures.length === 0
        ? noEligibleMessage
        : 'Select enclosure'

  const enclosureDropdownDisabled =
    !selectedFacilityId || loadingEnclosures || eligibleEnclosures.length === 0

  const canTransfer =
    !submitting &&
    !loadingEnclosures &&
    selectedAnimals.length > 0 &&
    Boolean(selectedFacilityId) &&
    Boolean(selectedDestination) &&
    !validationError

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Transfer Animals from ${currentEnclosure.id}`}
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        className="fixed inset-0 bg-stone-950/45 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full sm:max-w-[470px] bg-white rounded-t-2xl sm:rounded-2xl border border-[#E5E7EB] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 pt-4 pb-3 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#E8F8EA] text-[#0E8F1A] flex items-center justify-center shrink-0">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[18px] sm:text-[19px] font-extrabold text-[#111827] leading-tight truncate">
                {showAllMovements ? 'Movement History' : 'Transfer Animals'}
              </h2>
              <p className="text-[12px] font-medium text-[#4B5563] truncate mt-0.5">
                {showAllMovements
                  ? `${movements.length} recorded ${movements.length === 1 ? 'movement' : 'movements'}`
                  : `From: ${currentEnclosure.facilityName}  |  ${currentEnclosure.id}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close transfer modal"
            className="p-1.5 rounded-lg text-[#111827] hover:bg-[#F3F4F6] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {showAllMovements ? (
          <div className="px-5 pb-4 space-y-3 overflow-y-auto flex-1">
            <button
              type="button"
              onClick={() => setShowAllMovements(false)}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#0E8F1A] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Transfer</span>
            </button>

            {movements.length === 0 ? (
              <div className="rounded-xl bg-[#F4F5F7] px-4 py-8 text-center text-[12.5px] text-[#6B7280]">
                No animal movements recorded yet.
              </div>
            ) : (
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-0.5">
                {movements.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl bg-[#F4F5F7] border border-[#E5E7EB]/70 px-3.5 py-2.5 text-[12px]"
                  >
                    <p className="font-bold text-[#111827]">
                      {m.animalId} ({m.animalName}):{' '}
                      <span className="font-semibold text-[#374151]">
                        {m.fromEnclosureId ?? 'Intake'} → {m.toEnclosureId}
                      </span>
                    </p>
                    <p className="text-[11.5px] text-[#4B5563] mt-0.5">
                      {formatMovementDate(m.movedAt)}
                      {m.toFacilityName ? ` · ${m.toFacilityName}` : ''}
                      {m.reason ? ` · ${m.reason}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            onScroll={(e) => {
              if (e.target === e.currentTarget && openDropdown !== null) {
                setOpenDropdown(null)
              }
            }}
            className="px-5 pb-4 space-y-3 overflow-y-auto flex-1"
          >
            {/* Select Animal(s) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[13px] font-bold text-[#111827]">Select Animal(s)</span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#E8F8EA] text-[#0E8F1A] text-[11.5px] font-bold tabular-nums">
                  {selectedIds.length} selected
                </span>
              </div>

              <div className="border border-[#E5E7EB] rounded-xl divide-y divide-[#F3F4F6] max-h-[164px] overflow-y-auto bg-white">
                {assignedAnimals.map((animal) => {
                  const checked = selectedIds.includes(animal.id)
                  return (
                    <label
                      key={animal.id}
                      className={`flex items-center gap-3 px-3 py-2 cursor-pointer transition-colors ${
                        checked ? 'bg-[#E8F8EA]/80' : 'hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAnimal(animal.id)}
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
                        <p className="text-[12.5px] font-extrabold text-[#111827] leading-tight truncate">
                          {animal.id}{' '}
                          <span className="font-medium text-[#374151]">· {animal.name}</span>
                        </p>
                        <p className="text-[11px] font-medium text-[#4B5563] leading-tight truncate mt-0.5">
                          {animal.sex !== 'Unknown' ? animal.sex : animal.species}
                        </p>
                      </div>
                    </label>
                  )
                })}
              </div>
            </div>

            {/* Destination Facility & Destination Enclosure */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12.5px] font-bold text-[#111827] mb-1">
                  Destination Facility <span className="text-[#DC2626]">*</span>
                </label>
                <CompactSelect
                  ariaLabel="Destination Facility"
                  icon={<Building2 className="w-4 h-4 text-[#0E8F1A]" />}
                  value={selectedFacilityId}
                  placeholder="Select facility"
                  options={liveFacilities.map((f) => ({ value: f.id, label: f.name }))}
                  isOpen={openDropdown === 'facility'}
                  onToggle={() =>
                    setOpenDropdown((prev) => (prev === 'facility' ? null : 'facility'))
                  }
                  onClose={() => setOpenDropdown(null)}
                  onChange={handleFacilityChange}
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-bold text-[#111827] mb-1">
                  Destination Enclosure <span className="text-[#DC2626]">*</span>
                </label>
                <CompactSelect
                  ariaLabel="Destination Enclosure"
                  icon={<LayoutGrid className="w-4 h-4 text-[#0E8F1A]" />}
                  value={effectiveDestinationId}
                  placeholder={enclosurePlaceholder}
                  disabled={enclosureDropdownDisabled}
                  options={eligibleEnclosures.map((enc) => ({
                    value: enc.id,
                    label: `${enc.id} · ${enc.name} (${enc.availableSlots} ${
                      enc.availableSlots === 1 ? 'slot' : 'slots'
                    } left)`,
                  }))}
                  isOpen={openDropdown === 'enclosure'}
                  onToggle={() =>
                    setOpenDropdown((prev) => (prev === 'enclosure' ? null : 'enclosure'))
                  }
                  onClose={() => setOpenDropdown(null)}
                  onChange={(val) => {
                    setDestinationEnclosureId(val)
                    setError(null)
                  }}
                />
              </div>
            </div>

            {selectedFacilityId && !loadingEnclosures && eligibleEnclosures.length === 0 && (
              <p
                role="status"
                className="px-3 py-2 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[12px] font-medium text-[#92400E]"
              >
                {noEligibleMessage}
              </p>
            )}

            {/* Transfer Reason (Optional) */}
            <div>
              <label className="block text-[12.5px] font-bold text-[#111827] mb-1">
                Transfer Reason (Optional)
              </label>
              <CompactSelect
                ariaLabel="Transfer Reason (Optional)"
                icon={<Tag className="w-4 h-4 text-[#0E8F1A]" />}
                value={reasonChoice}
                placeholder="Select reason"
                options={TRANSFER_REASONS.map((r) => ({ value: r, label: r }))}
                isOpen={openDropdown === 'reason'}
                onToggle={() =>
                  setOpenDropdown((prev) => (prev === 'reason' ? null : 'reason'))
                }
                onClose={() => setOpenDropdown(null)}
                onChange={(val) => setReasonChoice(val)}
                allowDeselect
              />

              {reasonChoice === 'Other' && (
                <input
                  type="text"
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  placeholder="Enter optional transfer reason..."
                  className="mt-2 w-full px-3.5 py-2 rounded-xl border border-[#E5E7EB] text-[12.5px] text-[#111827] placeholder-[#6B7280] focus:outline-none focus:border-[#0E8F1A]"
                />
              )}
            </div>

            {(error || validationError) && (
              <div className="px-3 py-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[12px] font-medium text-[#B91C1C]">
                {error ?? validationError}
              </div>
            )}

            {/* Compact Recent Movements (latest 1 + View All) */}
            <div className="pt-2 border-t border-[#F3F4F6]">
              <div className="flex items-center justify-between mb-1.5">
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#111827]">
                  <History className="w-4 h-4 text-[#0E8F1A]" />
                  <span>Recent Movements</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowAllMovements(true)}
                  className="text-[12px] font-bold text-[#0E8F1A] hover:underline"
                >
                  View All
                </button>
              </div>

              {latestMovement ? (
                <div className="rounded-xl bg-[#F4F5F7] px-3.5 py-2.5 text-[12px]">
                  <p className="font-bold text-[#111827] truncate">
                    {latestMovement.animalId} ({latestMovement.animalName}):{' '}
                    <span className="font-medium text-[#374151]">
                      {latestMovement.fromEnclosureId ?? 'Intake'} → {latestMovement.toEnclosureId}
                    </span>
                  </p>
                  <p className="text-[11px] font-medium text-[#4B5563] mt-0.5 truncate">
                    {formatMovementDate(latestMovement.movedAt)}
                    {latestMovement.reason ? ` · ${latestMovement.reason}` : ''}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl bg-[#F4F5F7] px-3.5 py-2.5 text-[11.5px] text-[#6B7280]">
                  No recent movements recorded yet.
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="pt-1 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl border border-[#D1D5DB] bg-white text-[13px] font-bold text-[#111827] hover:bg-[#F9FAFB] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!canTransfer}
                className="px-5 py-2.5 rounded-xl bg-[#0B8E15] hover:bg-[#097511] text-white text-[13px] font-bold inline-flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                <ArrowLeftRight className="w-4 h-4 shrink-0" />
                <span>{submitting ? 'Transferring...' : 'Transfer'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
