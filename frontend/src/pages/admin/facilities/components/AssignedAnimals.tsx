import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeftRight, ChevronRight, PawPrint, Plus } from 'lucide-react'
import type { FacilityAnimalRecord } from '../../../../types/animal'
import type { EnrichedEnclosure } from '../../../../types/enclosure'

interface AssignedAnimalsProps {
  enclosure: EnrichedEnclosure
  animals: FacilityAnimalRecord[]
  onOpenAddAnimals: () => void
  onOpenTransfer: () => void
  onCloseQuickView?: () => void
}

function SexIndicator({ sex }: { sex?: string }) {
  if (sex === 'Male') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] sm:text-[12.5px] font-semibold text-[#1F2937] whitespace-nowrap">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="#2563EB"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-3.5 h-3.5 shrink-0"
          aria-hidden="true"
        >
          <circle cx="6.5" cy="9.5" r="4" />
          <path d="M9.5 6.5 L13.5 2.5" />
          <path d="M10 2.5 H13.5 V6" />
        </svg>
        <span>Male</span>
      </span>
    )
  }

  if (sex === 'Female') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] sm:text-[12.5px] font-semibold text-[#1F2937] whitespace-nowrap">
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="#9333EA"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-3.5 h-3.5 shrink-0"
          aria-hidden="true"
        >
          <circle cx="8" cy="6" r="4" />
          <path d="M8 10 V14.5" />
          <path d="M5.75 12.5 H10.25" />
        </svg>
        <span>Female</span>
      </span>
    )
  }

  return (
    <span className="text-[12px] font-medium text-[#6B7280] whitespace-nowrap">
      {sex || 'Unknown'}
    </span>
  )
}

function AssignedAnimalRow({
  animal,
  onSelect,
}: {
  animal: FacilityAnimalRecord
  onSelect: () => void
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const imgFailed = !animal.image || failedSrc === animal.image

  return (
    <button
      type="button"
      onClick={onSelect}
      className="group w-full text-left py-2 px-3.5 sm:px-4 hover:bg-[#F7F9F7] transition-colors flex items-center justify-between gap-2.5 cursor-pointer"
    >
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
        {imgFailed ? (
          <div className="w-11 h-8 rounded-lg bg-[#EEF9F0] border border-[#DCFCE7] flex items-center justify-center text-[#15803D] shrink-0">
            <PawPrint className="w-4 h-4" />
          </div>
        ) : (
          <img
            src={animal.image}
            alt={`${animal.id} ${animal.name}`}
            referrerPolicy="no-referrer"
            onError={() => setFailedSrc(animal.image ?? null)}
            className="w-11 h-8 rounded-lg object-cover border border-[#E5E7EB] bg-[#F7F9F7] shrink-0"
          />
        )}

        <div className="min-w-0">
          <p className="text-[12.5px] sm:text-[13px] font-extrabold text-[#111827] leading-tight truncate">
            {animal.id}
            {animal.name ? ` · ${animal.name}` : ''}
          </p>
          <p className="text-[11px] sm:text-[11.5px] font-medium text-[#4B5563] leading-tight truncate mt-0.5">
            {animal.species}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        <div className="min-w-[66px]">
          <SexIndicator sex={animal.sex} />
        </div>
        <ChevronRight
          aria-hidden="true"
          className="w-4 h-4 text-[#111827] group-hover:text-[#15803D] transition-colors shrink-0"
        />
      </div>
    </button>
  )
}

export default function AssignedAnimals({
  enclosure,
  animals,
  onOpenAddAnimals,
  onOpenTransfer,
  onCloseQuickView,
}: AssignedAnimalsProps) {
  const navigate = useNavigate()

  const assignedAnimals = useMemo(
    () => animals.filter((a) => !a.archived && a.enclosureId === enclosure.id),
    [animals, enclosure.id],
  )

  return (
    <section
      aria-label="Assigned Animals"
      className="bg-white rounded-2xl border border-[#ECEFEF] shadow-[0_2px_8px_rgba(15,23,42,0.03)] overflow-hidden flex flex-col justify-between h-full"
    >
      <div className="flex-1 flex flex-col min-h-0">
        {/* Soft green section header */}
        <div className="px-4 py-2.5 sm:py-3 bg-[#EEF9F0] border-b border-[#DCFCE7] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <PawPrint className="w-4 h-4 text-[#15803D] shrink-0" />
            <h3 className="text-[14px] sm:text-[15px] font-extrabold text-[#111827] tabular-nums truncate">
              Assigned Animals ({enclosure.assignedCount}/{enclosure.capacity})
            </h3>
          </div>

          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums shrink-0 ${
              enclosure.availableSlots > 0
                ? 'bg-[#DCFCE7] text-[#15803D]'
                : 'bg-[#FEE2E2] text-[#DC2626]'
            }`}
          >
            {enclosure.availableSlots} {enclosure.availableSlots === 1 ? 'slot' : 'slots'} available
          </span>
        </div>

        {/* Compact clickable animal rows */}
        <div className="divide-y divide-[#F3F4F6] max-h-[224px] overflow-y-auto">
          {assignedAnimals.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-xs font-semibold text-[#4B5563]">
                No animals currently assigned
              </p>
              <p className="text-[11px] text-[#6B7280] mt-1">
                Use &ldquo;+ Add Animals&rdquo; below to assign compatible animals.
              </p>
            </div>
          ) : (
            assignedAnimals.map((animal) => (
              <AssignedAnimalRow
                key={animal.id}
                animal={animal}
                onSelect={() => {
                  onCloseQuickView?.()
                  navigate(`/admin/animals/${encodeURIComponent(animal.id)}`)
                }}
              />
            ))
          )}
        </div>
      </div>

      {/* Bottom side-by-side + Add Animals & Transfer buttons */}
      <div className="p-3.5 pt-2.5 border-t border-[#F3F4F6] bg-white">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onOpenAddAnimals}
            className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-[13px] font-bold shadow-xs transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4 stroke-[2.5] shrink-0" />
            <span>Add Animals</span>
          </button>

          <button
            type="button"
            onClick={onOpenTransfer}
            disabled={assignedAnimals.length === 0}
            className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border-[1.5px] border-[#15803D]/65 bg-white hover:bg-[#F0FDF4] text-[#15803D] text-xs sm:text-[13px] font-bold transition-colors disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <ArrowLeftRight className="w-4 h-4 shrink-0" />
            <span>Transfer</span>
          </button>
        </div>
      </div>
    </section>
  )
}
