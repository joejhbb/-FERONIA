import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Filter, Plus, RotateCcw } from 'lucide-react'
import type { AnimalFilterState } from '../../../../types/animal'

interface AnimalFiltersBarProps {
  filters: AnimalFilterState
  facilityOptions: Array<{ id: string; name: string }>
  enclosureOptions: Array<{ id: string; name: string; facilityId: string }>
  speciesOptions: string[]
  onUpdateFilter: <K extends keyof AnimalFilterState>(key: K, value: AnimalFilterState[K]) => void
  onResetFilters: () => void
  onOpenAddModal: () => void
}

type OpenMenuKey = 'filter' | 'species' | 'facility' | 'enclosure' | null

function shortenFacility(name: string): string {
  if (name.startsWith('Main Facility')) return 'Main Facility'
  if (name.startsWith('Additional Residential Property')) return 'Additional Property'
  return name
}

export default function AnimalFiltersBar({
  filters,
  facilityOptions,
  enclosureOptions,
  speciesOptions,
  onUpdateFilter,
  onResetFilters,
  onOpenAddModal,
}: AnimalFiltersBarProps) {
  const [openMenu, setOpenMenu] = useState<OpenMenuKey>(null)
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(event.target as Node)) {
        setOpenMenu(null)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const hasStatusOrSexFilter = filters.status !== 'All' || filters.sex !== 'All'
  const hasAnyActiveFilter =
    hasStatusOrSexFilter ||
    filters.species !== 'All' ||
    filters.facility !== 'All' ||
    filters.enclosure !== 'All'

  const selectedFacilityLabel =
    filters.facility === 'All'
      ? 'Facility'
      : filters.facility === 'Unassigned'
        ? 'Unassigned'
        : shortenFacility(
            facilityOptions.find((f) => f.id === filters.facility)?.name ?? filters.facility,
          )

  const selectedEnclosureLabel =
    filters.enclosure === 'All' ? 'Enclosure' : filters.enclosure

  const selectedSpeciesLabel = filters.species === 'All' ? 'Species' : filters.species

  const pillClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap ${
      active
        ? 'bg-[#F0FDF4] border-[#15803D]/40 text-[#15803D]'
        : 'bg-white border-stone-200/90 hover:border-stone-300 text-stone-700'
    }`

  return (
    <div ref={barRef} className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        {/* Filter Popover (Status + Sex + Reset) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((prev) => (prev === 'filter' ? null : 'filter'))}
            aria-expanded={openMenu === 'filter'}
            className={pillClass(hasStatusOrSexFilter)}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filter</span>
            {hasStatusOrSexFilter && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" aria-hidden="true" />
            )}
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${
                openMenu === 'filter' ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openMenu === 'filter' && (
            <div className="absolute left-0 mt-1.5 w-56 bg-white rounded-2xl border border-stone-200 shadow-lg p-3 z-30 space-y-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                  Assignment Status
                </p>
                <div className="space-y-1">
                  {[
                    { value: 'All', label: 'All Animals' },
                    { value: 'Active', label: 'Assigned' },
                    { value: 'Unassigned', label: 'Unassigned' },
                    { value: 'Archived', label: 'Archived' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        onUpdateFilter('status', opt.value)
                        setOpenMenu(null)
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between transition-colors ${
                        filters.status === opt.value
                          ? 'bg-[#DCFCE7] text-[#15803D] font-semibold'
                          : 'text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {filters.status === opt.value && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-stone-100 pt-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                  Sex
                </p>
                <div className="grid grid-cols-2 gap-1">
                  {[
                    { value: 'All', label: 'All' },
                    { value: 'Male', label: 'Male' },
                    { value: 'Female', label: 'Female' },
                    { value: 'Unknown', label: 'Unspecified' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        onUpdateFilter('sex', opt.value)
                        setOpenMenu(null)
                      }}
                      className={`px-2 py-1.5 rounded-lg text-xs font-medium text-center transition-colors ${
                        filters.sex === opt.value
                          ? 'bg-[#DCFCE7] text-[#15803D] font-semibold'
                          : 'bg-stone-50 text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {hasAnyActiveFilter && (
                <button
                  type="button"
                  onClick={() => {
                    onResetFilters()
                    setOpenMenu(null)
                  }}
                  className="w-full pt-2 border-t border-stone-100 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#15803D] hover:underline"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset All Filters</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Species Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((prev) => (prev === 'species' ? null : 'species'))}
            aria-expanded={openMenu === 'species'}
            className={pillClass(filters.species !== 'All')}
          >
            <span className="max-w-28 truncate">{selectedSpeciesLabel}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${
                openMenu === 'species' ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openMenu === 'species' && (
            <div className="absolute left-0 mt-1.5 w-52 max-h-64 overflow-y-auto bg-white rounded-2xl border border-stone-200 shadow-lg p-1.5 z-30 space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  onUpdateFilter('species', 'All')
                  setOpenMenu(null)
                }}
                className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between ${
                  filters.species === 'All'
                    ? 'bg-[#DCFCE7] text-[#15803D] font-semibold'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
              >
                <span>All Species</span>
                {filters.species === 'All' && <Check className="w-3.5 h-3.5" />}
              </button>
              {speciesOptions.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => {
                    onUpdateFilter('species', sp)
                    setOpenMenu(null)
                  }}
                  className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between ${
                    filters.species === sp
                      ? 'bg-[#DCFCE7] text-[#15803D] font-semibold'
                      : 'text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  <span className="truncate">{sp}</span>
                  {filters.species === sp && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Facility Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((prev) => (prev === 'facility' ? null : 'facility'))}
            aria-expanded={openMenu === 'facility'}
            className={pillClass(filters.facility !== 'All')}
          >
            <span className="max-w-28 truncate">{selectedFacilityLabel}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${
                openMenu === 'facility' ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openMenu === 'facility' && (
            <div className="absolute left-0 mt-1.5 w-60 max-h-64 overflow-y-auto bg-white rounded-2xl border border-stone-200 shadow-lg p-1.5 z-30 space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  onUpdateFilter('facility', 'All')
                  setOpenMenu(null)
                }}
                className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between ${
                  filters.facility === 'All'
                    ? 'bg-[#DCFCE7] text-[#15803D] font-semibold'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
              >
                <span>All Facilities</span>
                {filters.facility === 'All' && <Check className="w-3.5 h-3.5" />}
              </button>
              {facilityOptions.map((fac) => (
                <button
                  key={fac.id}
                  type="button"
                  onClick={() => {
                    onUpdateFilter('facility', fac.id)
                    setOpenMenu(null)
                  }}
                  className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between ${
                    filters.facility === fac.id
                      ? 'bg-[#DCFCE7] text-[#15803D] font-semibold'
                      : 'text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  <span className="truncate">{fac.name}</span>
                  {filters.facility === fac.id && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  onUpdateFilter('facility', 'Unassigned')
                  setOpenMenu(null)
                }}
                className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between ${
                  filters.facility === 'Unassigned'
                    ? 'bg-[#DCFCE7] text-[#15803D] font-semibold'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
              >
                <span>Unassigned</span>
                {filters.facility === 'Unassigned' && <Check className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}
        </div>

        {/* Enclosure Dropdown */}
        <div className="relative">
          <button
            type="button"
            disabled={filters.facility === 'Unassigned'}
            onClick={() => setOpenMenu((prev) => (prev === 'enclosure' ? null : 'enclosure'))}
            aria-expanded={openMenu === 'enclosure'}
            className={`${pillClass(filters.enclosure !== 'All')} disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <span className="max-w-28 truncate">{selectedEnclosureLabel}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${
                openMenu === 'enclosure' ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openMenu === 'enclosure' && (
            <div className="absolute left-0 mt-1.5 w-60 max-h-64 overflow-y-auto bg-white rounded-2xl border border-stone-200 shadow-lg p-1.5 z-30 space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  onUpdateFilter('enclosure', 'All')
                  setOpenMenu(null)
                }}
                className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between ${
                  filters.enclosure === 'All'
                    ? 'bg-[#DCFCE7] text-[#15803D] font-semibold'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
              >
                <span>All Enclosures</span>
                {filters.enclosure === 'All' && <Check className="w-3.5 h-3.5" />}
              </button>
              {enclosureOptions.map((enc) => (
                <button
                  key={enc.id}
                  type="button"
                  onClick={() => {
                    onUpdateFilter('enclosure', enc.id)
                    setOpenMenu(null)
                  }}
                  className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between ${
                    filters.enclosure === enc.id
                      ? 'bg-[#DCFCE7] text-[#15803D] font-semibold'
                      : 'text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  <span className="truncate">
                    {enc.id} · {enc.name}
                  </span>
                  {filters.enclosure === enc.id && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              ))}
              {enclosureOptions.length === 0 && (
                <p className="px-2.5 py-2 text-[11px] text-stone-400">
                  No enclosures for selected facility.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add Animal CTA */}
      <button
        type="button"
        onClick={onOpenAddModal}
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold shadow-xs transition-colors shrink-0"
      >
        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
        <span>Add Animal</span>
      </button>
    </div>
  )
}
