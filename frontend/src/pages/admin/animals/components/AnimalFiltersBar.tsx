import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, MapPin, Plus, RotateCcw } from 'lucide-react'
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

type OpenMenuKey = 'species' | 'sex' | 'status' | 'location' | null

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

  const hasStatusFilter = filters.healthStatus !== 'All' || filters.status !== 'All'
  const hasLocationFilter = filters.facility !== 'All' || filters.enclosure !== 'All'
  const hasAnyActiveFilter =
    hasStatusFilter || hasLocationFilter || filters.species !== 'All' || filters.sex !== 'All'

  const selectedSpeciesLabel = filters.species === 'All' ? 'Species' : filters.species
  const selectedSexLabel =
    filters.sex === 'All' ? 'Sex' : filters.sex === 'Unknown' ? 'Unspecified' : filters.sex
  const selectedStatusLabel =
    filters.healthStatus !== 'All'
      ? filters.healthStatus
      : filters.status === 'Active'
        ? 'Assigned'
        : filters.status !== 'All'
          ? filters.status
          : 'Status'

  const controlClass = (active: boolean) =>
    `inline-flex items-center justify-between sm:justify-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 shadow-2xs w-full sm:w-auto ${
      active
        ? 'bg-[#EEF9F0] border-[#078B36]/40 text-[#078B36]'
        : 'bg-white border-stone-200/90 hover:border-stone-300 text-stone-800'
    }`

  return (
    <div ref={barRef} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
      <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2">
        {/* Species Dropdown */}
        <div className="relative min-w-0">
          <button
            type="button"
            onClick={() => setOpenMenu((prev) => (prev === 'species' ? null : 'species'))}
            aria-expanded={openMenu === 'species'}
            className={controlClass(filters.species !== 'All')}
          >
            <span className="truncate max-w-24 sm:max-w-28">{selectedSpeciesLabel}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 shrink-0 transition-transform ${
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
                    ? 'bg-[#DCFCE7] text-[#078B36] font-semibold'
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
                      ? 'bg-[#DCFCE7] text-[#078B36] font-semibold'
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

        {/* Sex Dropdown */}
        <div className="relative min-w-0">
          <button
            type="button"
            onClick={() => setOpenMenu((prev) => (prev === 'sex' ? null : 'sex'))}
            aria-expanded={openMenu === 'sex'}
            className={controlClass(filters.sex !== 'All')}
          >
            <span className="truncate">{selectedSexLabel}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                openMenu === 'sex' ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openMenu === 'sex' && (
            <div className="absolute left-0 mt-1.5 w-44 bg-white rounded-2xl border border-stone-200 shadow-lg p-1.5 z-30 space-y-0.5">
              {[
                { value: 'All', label: 'All Sexes' },
                { value: 'Male', label: '♂ Male' },
                { value: 'Female', label: '♀ Female' },
                { value: 'Unknown', label: 'Unspecified' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onUpdateFilter('sex', opt.value)
                    setOpenMenu(null)
                  }}
                  className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between ${
                    filters.sex === opt.value
                      ? 'bg-[#DCFCE7] text-[#078B36] font-semibold'
                      : 'text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  <span>{opt.label}</span>
                  {filters.sex === opt.value && <Check className="w-3.5 h-3.5" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Status Dropdown (Health Status + Assignment Status + Reset) */}
        <div className="relative min-w-0">
          <button
            type="button"
            onClick={() => setOpenMenu((prev) => (prev === 'status' ? null : 'status'))}
            aria-expanded={openMenu === 'status'}
            className={controlClass(hasStatusFilter)}
          >
            <span className="truncate max-w-24 sm:max-w-28">{selectedStatusLabel}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                openMenu === 'status' ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openMenu === 'status' && (
            <div className="absolute right-0 sm:left-0 mt-1.5 w-56 bg-white rounded-2xl border border-stone-200 shadow-lg p-3 z-30 space-y-3">
              <div>
                <p className="text-[11px] font-bold text-stone-500 mb-1.5">Health Status</p>
                <div className="space-y-0.5">
                  {[
                    { value: 'All', label: 'All Health Statuses' },
                    { value: 'Healthy', label: 'Healthy' },
                    { value: 'Under Treatment', label: 'Under Treatment' },
                    { value: 'Injured', label: 'Injured' },
                    { value: 'Under Observation', label: 'Under Observation' },
                    { value: 'Critical', label: 'Critical / Quarantine' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        onUpdateFilter('healthStatus', opt.value)
                        setOpenMenu(null)
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between transition-colors ${
                        filters.healthStatus === opt.value
                          ? 'bg-[#DCFCE7] text-[#078B36] font-semibold'
                          : 'text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {filters.healthStatus === opt.value && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-stone-100 pt-2.5">
                <p className="text-[11px] font-bold text-stone-500 mb-1.5">Assignment</p>
                <div className="grid grid-cols-2 gap-1">
                  {[
                    { value: 'All', label: 'All' },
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
                      className={`px-2 py-1.5 rounded-lg text-xs font-medium text-center transition-colors ${
                        filters.status === opt.value
                          ? 'bg-[#DCFCE7] text-[#078B36] font-semibold'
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
                  className="w-full pt-2 border-t border-stone-100 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#078B36] hover:underline"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset All Filters</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Compact Facility / Enclosure Filter Popover (preserves existing location filtering) */}
        <div className="relative hidden sm:block">
          <button
            type="button"
            onClick={() => setOpenMenu((prev) => (prev === 'location' ? null : 'location'))}
            aria-expanded={openMenu === 'location'}
            aria-label="Filter by facility or enclosure"
            title="Filter by facility or enclosure"
            className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors shadow-2xs relative ${
              hasLocationFilter
                ? 'bg-[#EEF9F0] border-[#078B36]/40 text-[#078B36]'
                : 'bg-white border-stone-200/90 hover:border-stone-300 text-stone-600'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            {hasLocationFilter && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#078B36] ring-2 ring-white" />
            )}
          </button>

          {openMenu === 'location' && (
            <div className="absolute left-0 mt-1.5 w-60 max-h-72 overflow-y-auto bg-white rounded-2xl border border-stone-200 shadow-lg p-3 z-30 space-y-3">
              <div>
                <p className="text-[11px] font-bold text-stone-500 mb-1">Facility</p>
                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => onUpdateFilter('facility', 'All')}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between ${
                      filters.facility === 'All'
                        ? 'bg-[#DCFCE7] text-[#078B36] font-semibold'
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
                      onClick={() => onUpdateFilter('facility', fac.id)}
                      className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between ${
                        filters.facility === fac.id
                          ? 'bg-[#DCFCE7] text-[#078B36] font-semibold'
                          : 'text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      <span className="truncate">{shortenFacility(fac.name)}</span>
                      {filters.facility === fac.id && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => onUpdateFilter('facility', 'Unassigned')}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between ${
                      filters.facility === 'Unassigned'
                        ? 'bg-[#DCFCE7] text-[#078B36] font-semibold'
                        : 'text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <span>Unassigned</span>
                    {filters.facility === 'Unassigned' && <Check className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {filters.facility !== 'Unassigned' && (
                <div className="border-t border-stone-100 pt-2.5">
                  <p className="text-[11px] font-bold text-stone-500 mb-1">Enclosure</p>
                  <div className="space-y-0.5 max-h-36 overflow-y-auto">
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateFilter('enclosure', 'All')
                        setOpenMenu(null)
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between ${
                        filters.enclosure === 'All'
                          ? 'bg-[#DCFCE7] text-[#078B36] font-semibold'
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
                            ? 'bg-[#DCFCE7] text-[#078B36] font-semibold'
                            : 'text-stone-700 hover:bg-stone-50'
                        }`}
                      >
                        <span className="truncate">
                          {enc.id} · {enc.name}
                        </span>
                        {filters.enclosure === enc.id && (
                          <Check className="w-3.5 h-3.5 shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {hasLocationFilter && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateFilter('facility', 'All')
                    onUpdateFilter('enclosure', 'All')
                    setOpenMenu(null)
                  }}
                  className="w-full pt-2 border-t border-stone-100 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#078B36] hover:underline"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Clear Location</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add Animal CTA (Full-width pill on mobile, right-aligned pill on desktop) */}
      <button
        type="button"
        onClick={onOpenAddModal}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 sm:py-1.5 rounded-full bg-[#078B36] hover:bg-[#06722C] text-white text-xs font-bold shadow-xs transition-colors whitespace-nowrap shrink-0"
      >
        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
        <span>Add Animal</span>
      </button>
    </div>
  )
}
