import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Calendar,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  Search,
  X,
} from 'lucide-react'
import type {
  EnrichedVetSchedule,
  SelectableScheduleAnimal,
  UrgentVetRequestRecord,
  VetScheduleType,
} from '../../../../types/healthBreeding'
import { createVetSchedule } from '../../../../services/healthBreedingService'

interface ScheduleCheckupModalProps {
  selectableAnimals: SelectableScheduleAnimal[]
  speciesOptions: string[]
  facilities: Array<{ id: string; name: string }>
  enclosures: Array<{ id: string; name: string; facilityId: string }>
  prefill?: {
    animalIds?: string[]
    type?: VetScheduleType
    remarks?: string
  } | null
  onClose: () => void
  onCreated: (result: {
    schedule: EnrichedVetSchedule
    urgentRequest: UrgentVetRequestRecord | null
  }) => Promise<void>
}

const TIME_SLOTS = [
  '8:00 AM',
  '8:30 AM',
  '9:00 AM',
  '9:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '1:00 PM',
  '1:30 PM',
  '2:00 PM',
  '2:30 PM',
  '3:00 PM',
  '3:30 PM',
  '4:00 PM',
  '4:30 PM',
]

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

function getDefaultScheduleDate(offsetDays = 1): string {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDisplayDate(isoDate: string): string {
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
  if (Number.isNaN(date.getTime())) return isoDate
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function parseIsoParts(isoDate: string): { year: number; month: number; day: number } {
  const parts = isoDate.split('-').map(Number)
  if (parts.length === 3 && !parts.some(Number.isNaN)) {
    return { year: parts[0], month: parts[1] - 1, day: parts[2] }
  }
  const now = new Date()
  return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() }
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const d = new Date(year, monthIndex, day)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dayStr = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dayStr}`
}

export default function ScheduleCheckupModal({
  selectableAnimals,
  speciesOptions,
  facilities,
  enclosures,
  prefill,
  onClose,
  onCreated,
}: ScheduleCheckupModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() => prefill?.animalIds ?? [])
  const [scheduleType, setScheduleType] = useState<VetScheduleType>(
    () => prefill?.type ?? 'Routine',
  )
  const [scheduledDate, setScheduledDate] = useState(() => getDefaultScheduleDate(1))
  const [scheduledTime, setScheduledTime] = useState('9:00 AM')
  const [remarks, setRemarks] = useState(() => prefill?.remarks ?? '')

  // Interactive dropdown / popup states (matching the 4 visual reference states)
  const [animalDropdownOpen, setAnimalDropdownOpen] = useState(false)
  const [filterPopupOpen, setFilterPopupOpen] = useState(false)
  const [datePickerOpen, setDatePickerOpen] = useState(false)
  const [timeDropdownOpen, setTimeDropdownOpen] = useState(false)
  const [typeDropdownOpen, setTypeDropdownOpen] = useState(false)

  // Calendar view state
  const [calendarCursor, setCalendarCursor] = useState<{ year: number; month: number }>(() => {
    const p = parseIsoParts(getDefaultScheduleDate(1))
    return { year: p.year, month: p.month }
  })

  // Search and committed filters
  const [animalSearch, setAnimalSearch] = useState('')
  const [speciesFilter, setSpeciesFilter] = useState('All')
  const [facilityFilter, setFacilityFilter] = useState('All')
  const [enclosureFilter, setEnclosureFilter] = useState('All')

  // Draft filters inside Filter Animals popup
  const [draftSpecies, setDraftSpecies] = useState('All')
  const [draftFacility, setDraftFacility] = useState('All')
  const [draftEnclosure, setDraftEnclosure] = useState('All')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const animalContainerRef = useRef<HTMLDivElement>(null)
  const dateContainerRef = useRef<HTMLDivElement>(null)
  const timeContainerRef = useRef<HTMLDivElement>(null)
  const typeContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutsideMouseDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (animalContainerRef.current && !animalContainerRef.current.contains(target)) {
        setAnimalDropdownOpen(false)
        setFilterPopupOpen(false)
      }
      if (dateContainerRef.current && !dateContainerRef.current.contains(target)) {
        setDatePickerOpen(false)
      }
      if (timeContainerRef.current && !timeContainerRef.current.contains(target)) {
        setTimeDropdownOpen(false)
      }
      if (typeContainerRef.current && !typeContainerRef.current.contains(target)) {
        setTypeDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideMouseDown)
    return () => document.removeEventListener('mousedown', handleOutsideMouseDown)
  }, [])

  const facilityMap = useMemo(
    () => new Map(facilities.map((f) => [f.id, f.name])),
    [facilities],
  )

  const draftScopedEnclosures = useMemo(() => {
    if (draftFacility === 'All') return enclosures
    return enclosures.filter((e) => e.facilityId === draftFacility)
  }, [enclosures, draftFacility])

  const filteredAnimals = useMemo(() => {
    const q = animalSearch.trim().toLowerCase()
    return selectableAnimals.filter((a) => {
      if (speciesFilter !== 'All' && a.species !== speciesFilter) return false
      if (facilityFilter !== 'All' && a.facilityId !== facilityFilter) return false
      if (enclosureFilter !== 'All' && a.enclosureId !== enclosureFilter) return false
      if (!q) return true
      const text = `${a.id} ${a.name} ${a.species} ${a.enclosureId ?? ''} ${a.facilityName ?? ''}`.toLowerCase()
      return text.includes(q)
    })
  }, [selectableAnimals, animalSearch, speciesFilter, facilityFilter, enclosureFilter])

  const hasActiveFilters =
    speciesFilter !== 'All' || facilityFilter !== 'All' || enclosureFilter !== 'All'

  const toggleAnimal = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
    setError(null)
  }

  const openFilterPopup = () => {
    setDraftSpecies(speciesFilter)
    setDraftFacility(facilityFilter)
    setDraftEnclosure(enclosureFilter)
    setFilterPopupOpen((prev) => !prev)
  }

  const handleApplyFilters = () => {
    // Applied filters narrow the list without clearing already selected animals
    setSpeciesFilter(draftSpecies)
    setFacilityFilter(draftFacility)
    setEnclosureFilter(draftEnclosure)
    setFilterPopupOpen(false)
  }

  const handleResetDraftFilters = () => {
    setDraftSpecies('All')
    setDraftFacility('All')
    setDraftEnclosure('All')
  }

  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(calendarCursor.year, calendarCursor.month, 1)
    const startWeekday = firstOfMonth.getDay()
    const daysInMonth = new Date(calendarCursor.year, calendarCursor.month + 1, 0).getDate()
    const cells: Array<{ iso: string; day: number } | null> = []

    for (let i = 0; i < startWeekday; i += 1) {
      cells.push(null)
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push({
        iso: toIsoDate(calendarCursor.year, calendarCursor.month, day),
        day,
      })
    }
    return cells
  }, [calendarCursor])

  const calendarMonthLabel = useMemo(() => {
    const date = new Date(calendarCursor.year, calendarCursor.month, 1)
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  }, [calendarCursor])

  const shiftCalendarMonth = (delta: number) => {
    setCalendarCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1)
      return { year: next.getFullYear(), month: next.getMonth() }
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedIds.length === 0) {
      setError('Select at least one animal before scheduling.')
      setAnimalDropdownOpen(true)
      return
    }
    if (!scheduledDate) {
      setError('Select a checkup date.')
      return
    }
    if (!scheduledTime) {
      setError('Select a checkup time.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      const result = await createVetSchedule({
        animalIds: selectedIds,
        scheduledDate,
        scheduledTime,
        scheduleType,
        remarks,
      })
      await onCreated({
        schedule: result.schedule,
        urgentRequest: result.urgentRequest,
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save schedule.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div
        className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="schedule-checkup-title"
        className="relative z-10 w-full max-w-[470px] bg-white rounded-[22px] border border-stone-200/90 shadow-2xl flex flex-col max-h-[92vh]"
      >
        {/* Header: Green calendar+ icon + "Schedule Checkup" + close X */}
        <div className="px-5 py-3.5 border-b border-stone-200/75 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <CalendarPlus className="w-6 h-6 text-[#15803D] shrink-0" />
            <h2
              id="schedule-checkup-title"
              className="font-sora text-[17px] sm:text-[18px] font-bold tracking-tight text-stone-900"
            >
              Schedule Checkup
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded-lg text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-3.5 overflow-y-auto sm:overflow-visible">
          {/* 1. Animal(s) * */}
          <div
            ref={animalContainerRef}
            className="grid grid-cols-1 sm:grid-cols-[82px_1fr] sm:items-start gap-1.5 sm:gap-2 relative"
          >
            <label className="text-[13px] font-bold text-stone-900 sm:pt-2">
              Animal(s) <span className="text-red-600">*</span>
            </label>

            <div className="relative min-w-0">
              {/* Selector Input Box */}
              <div
                role="button"
                tabIndex={0}
                aria-expanded={animalDropdownOpen}
                aria-label="Select animal(s)"
                onClick={() => {
                  setAnimalDropdownOpen((prev) => !prev)
                  setDatePickerOpen(false)
                  setTimeDropdownOpen(false)
                  setTypeDropdownOpen(false)
                  if (animalDropdownOpen) setFilterPopupOpen(false)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setAnimalDropdownOpen((prev) => !prev)
                  }
                }}
                className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-lg bg-white flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  animalDropdownOpen
                    ? 'border-[1.5px] border-[#15803D] ring-2 ring-[#15803D]/10'
                    : 'border border-stone-300 hover:border-stone-400'
                }`}
              >
                <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
                  {selectedIds.length === 0 ? (
                    <span className="text-[13px] text-stone-500 px-0.5">
                      Select animal(s)...
                    </span>
                  ) : (
                    selectedIds.map((id) => (
                      <span
                        key={id}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-0.5 rounded-full bg-[#DCFCE7] text-stone-900 text-xs font-semibold leading-tight"
                      >
                        <span>{id}</span>
                        <button
                          type="button"
                          onClick={() => toggleAnimal(id)}
                          aria-label={`Remove ${id}`}
                          className="p-0.5 rounded-full text-stone-700 hover:text-stone-950 hover:bg-[#BBF7D0]"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))
                  )}
                </div>

                <ChevronDown
                  className={`w-4 h-4 text-stone-600 shrink-0 transition-transform duration-150 ${
                    animalDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </div>

              {/* Animal Selection Dropdown Panel */}
              {animalDropdownOpen && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-white rounded-xl border border-stone-200 shadow-xl overflow-visible">
                  {/* Top Search + Filter Button */}
                  <div className="p-2.5 space-y-2 border-b border-stone-100">
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1 min-w-0">
                        <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="search"
                          value={animalSearch}
                          onChange={(e) => setAnimalSearch(e.target.value)}
                          placeholder="Search animal..."
                          className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-stone-50/70 border border-stone-200 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#15803D] focus:bg-white"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={openFilterPopup}
                        aria-label="Filter animals"
                        aria-expanded={filterPopupOpen}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                          filterPopupOpen || hasActiveFilters
                            ? 'bg-white border-[1.5px] border-[#15803D] text-stone-900'
                            : 'bg-white border border-stone-300 text-stone-700 hover:bg-stone-50'
                        }`}
                      >
                        <Filter className="w-3.5 h-3.5 text-stone-700" />
                        <span className={hasActiveFilters ? 'hidden sm:inline' : ''}>Filter</span>
                        {!hasActiveFilters && <ChevronDown className="w-3 h-3 text-stone-600" />}
                      </button>
                    </div>

                    {/* Active Filter Chips Row (State 3) */}
                    {hasActiveFilters && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {speciesFilter !== 'All' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DCFCE7] text-stone-900 text-[11px] font-semibold">
                            <span>Species: {speciesFilter}</span>
                            <button
                              type="button"
                              onClick={() => setSpeciesFilter('All')}
                              aria-label="Clear species filter"
                              className="hover:text-stone-950"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        )}

                        {facilityFilter !== 'All' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DCFCE7] text-stone-900 text-[11px] font-semibold">
                            <span>
                              Facility: {facilityMap.get(facilityFilter) ?? facilityFilter}
                            </span>
                            <button
                              type="button"
                              onClick={() => setFacilityFilter('All')}
                              aria-label="Clear facility filter"
                              className="hover:text-stone-950"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        )}

                        {enclosureFilter !== 'All' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DCFCE7] text-stone-900 text-[11px] font-semibold">
                            <span>Enclosure: {enclosureFilter}</span>
                            <button
                              type="button"
                              onClick={() => setEnclosureFilter('All')}
                              aria-label="Clear enclosure filter"
                              className="hover:text-stone-950"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Checklist of Animals */}
                  <div className="max-h-[188px] overflow-y-auto divide-y divide-stone-100/80">
                    {filteredAnimals.map((animal) => {
                      const isSelected = selectedIds.includes(animal.id)
                      return (
                        <button
                          key={animal.id}
                          type="button"
                          onClick={() => toggleAnimal(animal.id)}
                          className="w-full text-left px-3 py-2 flex items-center gap-2.5 hover:bg-stone-50 transition-colors"
                        >
                          <span
                            className={`w-[17px] h-[17px] rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
                              isSelected
                                ? 'bg-[#15803D] border-[#15803D] text-white'
                                : 'bg-white border-stone-300'
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>

                          <img
                            src={animal.image}
                            alt={animal.species}
                            referrerPolicy="no-referrer"
                            className="w-9 h-6 rounded object-cover border border-stone-200 bg-stone-100 shrink-0"
                          />

                          <span className="text-[12.5px] text-stone-900 truncate">
                            <span className="font-bold">{animal.id}</span>{' '}
                            <span className="text-stone-600 font-normal">({animal.species})</span>
                          </span>
                        </button>
                      )
                    })}

                    {filteredAnimals.length === 0 && (
                      <p className="px-4 py-6 text-center text-xs text-stone-500">
                        No animals match your search or filters.
                      </p>
                    )}
                  </div>

                  {/* Dropdown Footer: selected count + Clear */}
                  <div className="px-3 py-2 border-t border-stone-100 bg-white rounded-b-xl flex items-center justify-between text-xs">
                    <span className="font-medium text-stone-700 tabular-nums">
                      {selectedIds.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedIds([])}
                      disabled={selectedIds.length === 0}
                      className="font-bold text-[#15803D] hover:underline disabled:opacity-40 disabled:no-underline"
                    >
                      Clear
                    </button>
                  </div>

                  {/* State 2: Compact Filter Animals Popup */}
                  {filterPopupOpen && (
                    <div
                      role="dialog"
                      aria-label="Filter Animals"
                      className="absolute right-0 left-0 sm:left-6 top-1.5 z-40 bg-white rounded-xl border border-stone-200 shadow-2xl p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-sora text-xs sm:text-[13px] font-bold text-stone-900">
                          Filter Animals
                        </h3>
                        <button
                          type="button"
                          onClick={handleResetDraftFilters}
                          className="text-xs font-bold text-[#15803D] hover:underline"
                        >
                          Reset
                        </button>
                      </div>

                      <div className="space-y-2">
                        <div className="grid grid-cols-[72px_1fr] items-center gap-2">
                          <label className="text-xs font-semibold text-stone-700">Species</label>
                          <select
                            aria-label="Species filter"
                            value={draftSpecies}
                            onChange={(e) => setDraftSpecies(e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-xs text-stone-800 focus:outline-none focus:border-[#15803D]"
                          >
                            <option value="All">All Species</option>
                            {speciesOptions.map((sp) => (
                              <option key={sp} value={sp}>
                                {sp}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-[72px_1fr] items-center gap-2">
                          <label className="text-xs font-semibold text-stone-700">Facility</label>
                          <select
                            aria-label="Facility filter"
                            value={draftFacility}
                            onChange={(e) => {
                              setDraftFacility(e.target.value)
                              setDraftEnclosure('All')
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-xs text-stone-800 focus:outline-none focus:border-[#15803D]"
                          >
                            <option value="All">All Facilities</option>
                            {facilities.map((fac) => (
                              <option key={fac.id} value={fac.id}>
                                {fac.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-[72px_1fr] items-center gap-2">
                          <label className="text-xs font-semibold text-stone-700">Enclosure</label>
                          <select
                            aria-label="Enclosure filter"
                            value={draftEnclosure}
                            onChange={(e) => setDraftEnclosure(e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-xs text-stone-800 focus:outline-none focus:border-[#15803D]"
                          >
                            <option value="All">All Enclosures</option>
                            {draftScopedEnclosures.map((enc) => (
                              <option key={enc.id} value={enc.id}>
                                {enc.id} · {enc.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setFilterPopupOpen(false)}
                          className="px-3.5 py-1.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleApplyFilters}
                          className="px-4 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 2. Date * and 3. Time * */}
          <div className="grid grid-cols-1 sm:grid-cols-[82px_1fr] sm:items-center gap-1.5 sm:gap-2">
            <label className="text-[13px] font-bold text-stone-900">
              Date <span className="text-red-600">*</span>
            </label>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
              {/* Compact Calendar Date Picker */}
              <div ref={dateContainerRef} className="relative flex-1 min-w-[138px]">
                <button
                  type="button"
                  onClick={() => {
                    const parsed = parseIsoParts(scheduledDate)
                    setCalendarCursor({ year: parsed.year, month: parsed.month })
                    setDatePickerOpen((prev) => !prev)
                    setTimeDropdownOpen(false)
                    setTypeDropdownOpen(false)
                    setAnimalDropdownOpen(false)
                  }}
                  aria-label="Choose date"
                  aria-expanded={datePickerOpen}
                  className={`w-full h-[38px] px-2.5 rounded-lg bg-white flex items-center gap-2 text-[13px] text-stone-900 tabular-nums transition-colors ${
                    datePickerOpen
                      ? 'border-[1.5px] border-[#15803D] ring-2 ring-[#15803D]/10'
                      : 'border border-stone-300 hover:border-stone-400'
                  }`}
                >
                  <Calendar className="w-4 h-4 text-stone-600 shrink-0" />
                  <span className="truncate">{formatDisplayDate(scheduledDate)}</span>
                </button>

                {datePickerOpen && (
                  <div className="absolute left-0 top-full mt-1.5 z-30 w-64 bg-white rounded-xl border border-stone-200 shadow-xl p-3">
                    <div className="flex items-center justify-between mb-2">
                      <button
                        type="button"
                        onClick={() => shiftCalendarMonth(-1)}
                        aria-label="Previous month"
                        className="p-1 rounded-lg text-stone-600 hover:bg-stone-100"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="font-sora text-xs font-bold text-stone-900">
                        {calendarMonthLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => shiftCalendarMonth(1)}
                        aria-label="Next month"
                        className="p-1 rounded-lg text-stone-600 hover:bg-stone-100"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center mb-1">
                      {WEEKDAYS.map((day) => (
                        <span
                          key={day}
                          className="text-[10px] font-bold text-stone-400 py-0.5"
                        >
                          {day}
                        </span>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center">
                      {calendarDays.map((cell, idx) =>
                        cell ? (
                          <button
                            key={cell.iso}
                            type="button"
                            onClick={() => {
                              setScheduledDate(cell.iso)
                              setDatePickerOpen(false)
                              setError(null)
                            }}
                            className={`h-7 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                              scheduledDate === cell.iso
                                ? 'bg-[#15803D] text-white'
                                : 'text-stone-700 hover:bg-[#DCFCE7]'
                            }`}
                          >
                            {cell.day}
                          </button>
                        ) : (
                          <span key={`empty-${idx}`} />
                        ),
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Time * */}
              <div
                ref={timeContainerRef}
                className="flex items-center gap-2 flex-1 min-w-[140px] relative"
              >
                <label className="text-[13px] font-bold text-stone-900 shrink-0">
                  Time <span className="text-red-600">*</span>
                </label>

                <div className="relative flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setTimeDropdownOpen((prev) => !prev)
                      setDatePickerOpen(false)
                      setTypeDropdownOpen(false)
                      setAnimalDropdownOpen(false)
                    }}
                    aria-label="Choose time"
                    aria-expanded={timeDropdownOpen}
                    className={`w-full h-[38px] px-2.5 rounded-lg bg-white flex items-center justify-between gap-1.5 text-[13px] text-stone-900 tabular-nums transition-colors ${
                      timeDropdownOpen
                        ? 'border-[1.5px] border-[#15803D] ring-2 ring-[#15803D]/10'
                        : 'border border-stone-300 hover:border-stone-400'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <Clock className="w-4 h-4 text-stone-600 shrink-0" />
                      <span className="truncate">{scheduledTime}</span>
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-stone-600 shrink-0 transition-transform ${
                        timeDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {timeDropdownOpen && (
                    <div className="absolute right-0 left-0 top-full mt-1.5 z-30 max-h-48 overflow-y-auto bg-white rounded-xl border border-stone-200 shadow-xl py-1">
                      {TIME_SLOTS.map((slot) => {
                        const isSelected = scheduledTime === slot
                        return (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => {
                              setScheduledTime(slot)
                              setTimeDropdownOpen(false)
                              setError(null)
                            }}
                            className={`w-full px-3 py-1.5 text-left text-xs tabular-nums flex items-center justify-between transition-colors ${
                              isSelected
                                ? 'bg-[#DCFCE7] text-stone-900 font-bold'
                                : 'text-stone-700 hover:bg-stone-50'
                            }`}
                          >
                            <span>{slot}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-[#15803D]" />}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 4. Type * (Dropdown with only Routine & Urgent, active highlighted in light green) */}
          <div
            ref={typeContainerRef}
            className="grid grid-cols-1 sm:grid-cols-[82px_1fr] sm:items-center gap-1.5 sm:gap-2 relative"
          >
            <label className="text-[13px] font-bold text-stone-900">
              Type <span className="text-red-600">*</span>
            </label>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setTypeDropdownOpen((prev) => !prev)
                  setAnimalDropdownOpen(false)
                  setDatePickerOpen(false)
                  setTimeDropdownOpen(false)
                }}
                aria-label="Choose checkup type"
                aria-expanded={typeDropdownOpen}
                className={`w-full h-[38px] px-3 rounded-lg bg-white flex items-center justify-between text-[13px] font-medium text-stone-900 transition-colors ${
                  typeDropdownOpen
                    ? 'border-[1.5px] border-[#15803D] ring-2 ring-[#15803D]/10'
                    : 'border border-stone-300 hover:border-stone-400'
                }`}
              >
                <span>{scheduleType}</span>
                <ChevronDown
                  className={`w-4 h-4 text-stone-600 shrink-0 transition-transform ${
                    typeDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {typeDropdownOpen && (
                <div
                  role="listbox"
                  aria-label="Checkup Type options"
                  className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-white rounded-xl border border-stone-200 shadow-xl py-1 overflow-hidden"
                >
                  {(['Routine', 'Urgent'] as const).map((option) => {
                    const isSelected = scheduleType === option
                    return (
                      <button
                        key={option}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setScheduleType(option)
                          setTypeDropdownOpen(false)
                        }}
                        className={`w-full px-3 py-2 text-left text-[13px] flex items-center gap-2 transition-colors ${
                          isSelected
                            ? 'bg-[#DCFCE7] text-stone-900 font-bold'
                            : 'text-stone-800 hover:bg-stone-50 font-medium'
                        }`}
                      >
                        <span className="w-4 flex items-center justify-center shrink-0">
                          {isSelected && <Check className="w-3.5 h-3.5 text-stone-900" />}
                        </span>
                        <span>{option}</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 5. Remarks */}
          <div className="grid grid-cols-1 sm:grid-cols-[82px_1fr] sm:items-start gap-1.5 sm:gap-2">
            <label
              htmlFor="schedule-remarks-input"
              className="text-[13px] font-bold text-stone-900 sm:pt-2"
            >
              Remarks
            </label>

            <textarea
              id="schedule-remarks-input"
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional checkup remarks or clinical notes..."
              className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-[13px] text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#15803D] resize-none"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          {/* Footer Buttons: Cancel and Schedule */}
          <div className="pt-2.5 border-t border-stone-100 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-w-[100px] px-5 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-[13px] font-semibold text-stone-900 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-w-[132px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-[13px] font-semibold shadow-xs transition-colors"
            >
              <CalendarPlus className="w-4 h-4 shrink-0" />
              <span>{submitting ? 'Scheduling...' : 'Schedule'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
