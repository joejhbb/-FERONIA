import { ArrowDown, ArrowUp, ChevronRight } from 'lucide-react'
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

function SexIndicator({ sex }: { sex: AdminAnimalRecord['sex'] }) {
  if (sex === 'Male') {
    return (
      <span
        className="inline-flex items-center justify-center text-[15px] font-bold text-[#1D72E8]"
        title="Male"
        aria-label="Male"
      >
        ♂
      </span>
    )
  }
  if (sex === 'Female') {
    return (
      <span
        className="inline-flex items-center justify-center text-[15px] font-bold text-[#EC4899]"
        title="Female"
        aria-label="Female"
      >
        ♀
      </span>
    )
  }
  return (
    <span className="text-xs font-medium text-stone-400" title="Unspecified" aria-label="Unspecified">
      —
    </span>
  )
}

function AssignmentBadge({ status }: { status: AdminAnimalRecord['assignmentStatus'] }) {
  if (status === 'Active') {
    return (
      <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-semibold">
        Assigned
      </span>
    )
  }
  if (status === 'Archived') {
    return (
      <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-600 text-[11px] font-semibold">
        Archived
      </span>
    )
  }
  return (
    <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[11px] font-semibold">
      Unassigned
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
      <div className="bg-stone-50/70 rounded-xl border border-stone-200/80 px-6 py-10 text-center">
        <p className="font-sora text-sm font-bold text-stone-800">No animals match your filters</p>
        <p className="text-xs text-stone-500 mt-1">
          Try clearing your search query or adjusting the filter selections above.
        </p>
      </div>
    )
  }

  const renderSortHeader = (field: AnimalSortField, label: string, alignCenter = false) => {
    const isActive = sortField === field
    return (
      <button
        type="button"
        onClick={() => onSort(field)}
        className={`inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-stone-800 hover:text-[#15803D] transition-colors ${
          alignCenter ? 'justify-center' : ''
        }`}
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
      {/* Desktop / Tablet Compact Table */}
      <div className="hidden md:flex flex-col flex-1 rounded-xl border border-[#ECF2ED] overflow-hidden bg-white">
        <table className="w-full h-full border-collapse">
          <thead>
            <tr className="bg-[#E8F6EA] border-b border-[#D8EEDB] text-left">
              <th className="py-3 pl-3.5 pr-2">{renderSortHeader('id', 'ID')}</th>
              <th className="py-3 px-2.5">{renderSortHeader('name', 'Animal Name')}</th>
              <th className="py-3 px-2.5">{renderSortHeader('species', 'Species')}</th>
              <th className="py-3 px-2 text-center">{renderSortHeader('sex', 'Sex', true)}</th>
              <th className="py-3 px-2.5">{renderSortHeader('status', 'Assignment')}</th>
              <th className="py-3 pr-3 pl-1 w-7">
                <span className="sr-only">Open profile</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {animals.map((animal) => {
              const isSelected =
                (selectedAnimalId && animal.id.toUpperCase() === selectedAnimalId.toUpperCase()) ||
                (highlightedId && animal.id.toUpperCase() === highlightedId.toUpperCase())
              const displayName = animal.name || animal.species

              return (
                <tr
                  key={animal.id}
                  onClick={() => onSelectAnimal(animal)}
                  aria-selected={Boolean(isSelected)}
                  className={`group cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#EFFAF1]'
                      : 'hover:bg-stone-50/90'
                  }`}
                >
                  <td className="py-3 xl:py-3.5 pl-3.5 pr-2">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={animal.image}
                        alt={animal.species}
                        className="w-11 h-8 rounded-md object-cover border border-stone-200/80 bg-stone-100 shrink-0"
                      />
                      <span className="font-sora text-xs font-extrabold text-stone-900 tracking-tight whitespace-nowrap">
                        {animal.id}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 xl:py-3.5 px-2.5">
                    <span className="text-xs sm:text-[13px] font-medium text-stone-800 line-clamp-1">
                      {displayName}
                    </span>
                  </td>
                  <td className="py-3 xl:py-3.5 px-2.5">
                    <span
                      title={`${animal.species} (${animal.scientificName})`}
                      className="text-xs text-[#1E3A8A]/90 font-medium italic line-clamp-1"
                    >
                      {animal.species}
                    </span>
                  </td>
                  <td className="py-3 xl:py-3.5 px-2 text-center">
                    <SexIndicator sex={animal.sex} />
                  </td>
                  <td className="py-3 xl:py-3.5 px-2.5">
                    <AssignmentBadge status={animal.assignmentStatus} />
                  </td>
                  <td className="py-3 xl:py-3.5 pr-3 pl-1 text-right">
                    <ChevronRight
                      className={`w-4 h-4 transition-all inline-block ${
                        isSelected
                          ? 'text-[#15803D] translate-x-0.5'
                          : 'text-stone-400 group-hover:text-[#15803D] group-hover:translate-x-0.5'
                      }`}
                    />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Compact List */}
      <div className="md:hidden rounded-xl border border-stone-200/80 divide-y divide-stone-100 bg-white overflow-hidden">
        {animals.map((animal) => {
          const isSelected =
            (selectedAnimalId && animal.id.toUpperCase() === selectedAnimalId.toUpperCase()) ||
            (highlightedId && animal.id.toUpperCase() === highlightedId.toUpperCase())
          const displayName = animal.name || animal.species

          return (
            <button
              key={animal.id}
              type="button"
              onClick={() => onSelectAnimal(animal)}
              className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-2.5 transition-colors ${
                isSelected ? 'bg-[#EFFAF1]' : 'hover:bg-stone-50/70'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={animal.image}
                  alt={animal.species}
                  className="w-10 h-7 rounded-md object-cover border border-stone-200/70 bg-stone-100 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-sora text-xs font-extrabold text-stone-900">
                      {animal.id}
                    </span>
                    <SexIndicator sex={animal.sex} />
                  </div>
                  <p className="text-xs text-stone-600 truncate leading-tight">
                    {displayName} · <span className="italic">{animal.species}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <AssignmentBadge status={animal.assignmentStatus} />
                <ChevronRight className="w-4 h-4 text-stone-400" />
              </div>
            </button>
          )
        })}
      </div>
    </>
  )
}
