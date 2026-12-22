import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronRight,
  Eye,
  Stethoscope,
} from 'lucide-react'
import type { AdminAnimalRecord, AnimalSortField, SortDirection } from '../../../../types/animal'

interface AnimalTableProps {
  animals: AdminAnimalRecord[]
  sortField: AnimalSortField
  sortDirection: SortDirection
  selectedAnimalId?: string | null
  highlightedId?: string | null
  onSort: (field: AnimalSortField) => void
  onSelectAnimal: (animal: AdminAnimalRecord) => void
}

function SexLabel({ sex }: { sex: AdminAnimalRecord['sex'] }) {
  if (sex === 'Male') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-800 whitespace-nowrap">
        <span className="text-[14px] font-bold text-[#1D72E8] leading-none" aria-hidden="true">
          ♂
        </span>
        <span>Male</span>
      </span>
    )
  }
  if (sex === 'Female') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-800 whitespace-nowrap">
        <span className="text-[14px] font-bold text-[#EC4899] leading-none" aria-hidden="true">
          ♀
        </span>
        <span>Female</span>
      </span>
    )
  }
  return (
    <span className="text-xs font-medium text-stone-400" title="Unspecified">
      —
    </span>
  )
}

export function HealthStatusBadge({ status }: { status: string }) {
  const normalized = status.trim().toLowerCase()

  if (normalized === 'healthy') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E7F8EA] text-[#078B36] text-[11px] font-bold whitespace-nowrap">
        <CheckCircle2 className="w-3 h-3 shrink-0" />
        <span>Healthy</span>
      </span>
    )
  }

  if (normalized === 'under treatment') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[11px] font-bold whitespace-nowrap">
        <Stethoscope className="w-3 h-3 shrink-0" />
        <span>Under Treatment</span>
      </span>
    )
  }

  if (normalized === 'under observation') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[11px] font-bold whitespace-nowrap">
        <Eye className="w-3 h-3 shrink-0" />
        <span>Under Observation</span>
      </span>
    )
  }

  if (normalized === 'injured') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-700 text-[11px] font-bold whitespace-nowrap">
        <AlertTriangle className="w-3 h-3 shrink-0" />
        <span>Injured</span>
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold whitespace-nowrap">
      <AlertTriangle className="w-3 h-3 shrink-0" />
      <span>{status || 'Critical'}</span>
    </span>
  )
}

export default function AnimalTable({
  animals,
  sortField,
  sortDirection,
  selectedAnimalId,
  highlightedId,
  onSort,
  onSelectAnimal,
}: AnimalTableProps) {
  if (animals.length === 0) {
    return (
      <div className="px-6 py-10 text-center">
        <p className="text-sm font-bold text-stone-800">No animals match your filters</p>
        <p className="text-xs text-stone-500 mt-1">
          Try clearing your search query or adjusting the filter selections above.
        </p>
      </div>
    )
  }

  const renderSortHeader = (field: AnimalSortField, label: string) => {
    const isActive = sortField === field
    return (
      <button
        type="button"
        onClick={() => onSort(field)}
        className="inline-flex items-center gap-1 text-xs font-bold text-stone-800 hover:text-[#078B36] transition-colors whitespace-nowrap"
        aria-label={`Sort by ${label} (${isActive ? sortDirection : 'none'})`}
      >
        <span>{label}</span>
        {isActive &&
          (sortDirection === 'asc' ? (
            <ArrowUp className="w-3 h-3 text-stone-700" />
          ) : (
            <ArrowDown className="w-3 h-3 text-stone-700" />
          ))}
      </button>
    )
  }

  return (
    <>
      {/* Desktop / Tablet Compact Table: ID, Species, Sex, Health Status */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-[#E8F5EA] border-b border-[#D8EEDB] text-left">
              <th className="py-2.5 pl-4 pr-2">{renderSortHeader('id', 'ID')}</th>
              <th className="py-2.5 px-2.5">{renderSortHeader('species', 'Species')}</th>
              <th className="py-2.5 px-2.5">{renderSortHeader('sex', 'Sex')}</th>
              <th className="py-2.5 px-2.5">{renderSortHeader('healthStatus', 'Status')}</th>
              <th className="py-2.5 pr-3.5 pl-1 w-7">
                <span className="sr-only">View details</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {animals.map((animal) => {
              const isSelected =
                (selectedAnimalId && animal.id.toUpperCase() === selectedAnimalId.toUpperCase()) ||
                (highlightedId && animal.id.toUpperCase() === highlightedId.toUpperCase())

              return (
                <tr
                  key={animal.id}
                  onClick={() => onSelectAnimal(animal)}
                  aria-selected={Boolean(isSelected)}
                  className={`group cursor-pointer transition-colors ${
                    isSelected ? 'bg-[#E7F8EA]' : 'hover:bg-stone-50/90'
                  }`}
                >
                  <td className="py-2.5 pl-4 pr-2">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={animal.image}
                        alt={animal.species}
                        referrerPolicy="no-referrer"
                        className="w-11 h-7.5 rounded-md object-cover border border-stone-200/80 bg-stone-100 shrink-0"
                      />
                      <span className="text-xs font-extrabold text-stone-900 tracking-tight tabular-nums whitespace-nowrap">
                        {animal.id}
                      </span>
                    </div>
                  </td>

                  <td className="py-2.5 px-2.5">
                    <span
                      title={
                        animal.name && animal.name.toLowerCase() !== animal.species.toLowerCase()
                          ? `${animal.species} (${animal.name}) — ${animal.scientificName}`
                          : `${animal.species} — ${animal.scientificName}`
                      }
                      className="text-xs sm:text-[13px] font-medium text-stone-800 line-clamp-1"
                    >
                      {animal.species}
                    </span>
                  </td>

                  <td className="py-2.5 px-2.5">
                    <SexLabel sex={animal.sex} />
                  </td>

                  <td className="py-2.5 px-2.5">
                    <HealthStatusBadge status={animal.healthStatus} />
                  </td>

                  <td className="py-2.5 pr-3.5 pl-1 text-right">
                    <ChevronRight
                      className={`w-4 h-4 transition-transform inline-block ${
                        isSelected
                          ? 'text-[#078B36] translate-x-0.5'
                          : 'text-stone-500 group-hover:text-[#078B36] group-hover:translate-x-0.5'
                      }`}
                    />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Compact Animal Records List */}
      <div className="md:hidden divide-y divide-stone-100 bg-white">
        {animals.map((animal) => {
          const isSelected =
            (selectedAnimalId && animal.id.toUpperCase() === selectedAnimalId.toUpperCase()) ||
            (highlightedId && animal.id.toUpperCase() === highlightedId.toUpperCase())

          return (
            <button
              key={animal.id}
              type="button"
              onClick={() => onSelectAnimal(animal)}
              className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-2.5 transition-colors ${
                isSelected ? 'bg-[#E7F8EA]' : 'hover:bg-stone-50/70'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={animal.image}
                  alt={animal.species}
                  referrerPolicy="no-referrer"
                  className="w-11 h-8 rounded-lg object-cover border border-stone-200/70 bg-stone-100 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-stone-900 tabular-nums">
                      {animal.id}
                    </span>
                    <span className="text-stone-300">·</span>
                    <SexLabel sex={animal.sex} />
                  </div>
                  <p className="text-xs font-medium text-stone-700 truncate leading-tight mt-0.5">
                    {animal.species}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <HealthStatusBadge status={animal.healthStatus} />
                <ChevronRight
                  className={`w-4 h-4 shrink-0 ${
                    isSelected ? 'text-[#078B36]' : 'text-stone-400'
                  }`}
                />
              </div>
            </button>
          )
        })}
      </div>
    </>
  )
}
