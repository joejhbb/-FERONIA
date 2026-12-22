import { useMemo, useRef, useState } from 'react'
import {
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  Pencil,
  Plus,
  Search,
  Thermometer,
  Utensils,
} from 'lucide-react'
import type { CareTaskFrequency, SpeciesRecord } from '../../../../types/animal'
import CareTemplateModal from './CareTemplateModal'

const CARE_TEMPLATES_PAGE_SIZE = 5

interface SpeciesCareViewProps {
  speciesList: SpeciesRecord[]
  globalSearchQuery: string
  onSpeciesSaved: (saved: SpeciesRecord, isNew: boolean) => Promise<void> | void
}

function frequencyBadgeClasses(frequency: CareTaskFrequency): string {
  if (frequency === 'Daily') return 'bg-[#E6F8E8] text-[#078B36]'
  if (frequency === 'Weekly') return 'bg-[#E2ECFA] text-[#1E3A8A]'
  return 'bg-[#FEF3C7] text-[#B45309]'
}

export default function SpeciesCareView({
  speciesList,
  globalSearchQuery,
  onSpeciesSaved,
}: SpeciesCareViewProps) {
  const [localSearch, setLocalSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string | null>(null)
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null)

  const detailSectionRef = useRef<HTMLElement>(null)

  const filteredSpecies = useMemo(() => {
    const q = (localSearch || globalSearchQuery).trim().toLowerCase()
    if (!q) return speciesList
    return speciesList.filter((sp) => {
      const haystack = `${sp.commonName} ${sp.scientificName} ${sp.taxonGroup}`.toLowerCase()
      return haystack.includes(q)
    })
  }, [speciesList, localSearch, globalSearchQuery])

  const totalPages = Math.max(1, Math.ceil(filteredSpecies.length / CARE_TEMPLATES_PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)

  const paginatedSpecies = useMemo(() => {
    const startIndex = (currentPage - 1) * CARE_TEMPLATES_PAGE_SIZE
    return filteredSpecies.slice(startIndex, startIndex + CARE_TEMPLATES_PAGE_SIZE)
  }, [filteredSpecies, currentPage])

  const selectedSpecies = useMemo(() => {
    if (selectedSpeciesId) {
      const exact = filteredSpecies.find((sp) => sp.id === selectedSpeciesId)
      if (exact) return exact
    }
    return filteredSpecies[0] ?? null
  }, [filteredSpecies, selectedSpeciesId])

  const careTemplate = selectedSpecies?.careTemplate ?? null

  const pageNumbers = useMemo(() => {
    const maxVisible = 5
    if (totalPages <= maxVisible) {
      return Array.from({ length: totalPages }, (_, i) => i + 1)
    }
    const start = Math.max(1, Math.min(currentPage - 2, totalPages - maxVisible + 1))
    return Array.from({ length: maxVisible }, (_, i) => start + i)
  }, [currentPage, totalPages])

  const handleSelectSpecies = (speciesId: string) => {
    setSelectedSpeciesId(speciesId)
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      detailSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const handleModalSaved = async (saved: SpeciesRecord) => {
    const isNew = modalMode === 'create'
    setModalMode(null)
    setSelectedSpeciesId(saved.id)
    if (isNew) {
      const nextCount = speciesList.length + 1
      setLocalSearch('')
      setPage(Math.max(1, Math.ceil(nextCount / CARE_TEMPLATES_PAGE_SIZE)))
    }
    await onSpeciesSaved(saved, isNew)
  }

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(285px,0.44fr)_minmax(0,1fr)] xl:grid-cols-[318px_minmax(0,1fr)] gap-3.5 items-stretch">
        {/* Left Panel: Species Care Templates */}
        <section
          aria-label="Species Care Templates"
          className="bg-white rounded-2xl border border-[#E5ECE6] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 flex flex-col justify-between gap-3"
        >
          <div className="flex flex-col gap-3">
            {/* Header Row */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Layers className="w-6 h-6 text-[#078B36] shrink-0" />
                <h2 className="text-base font-extrabold text-stone-900 leading-tight truncate">
                  Species Care Templates
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setModalMode('create')}
                title="Add Species Care Template"
                aria-label="Add care template"
                className="w-7 h-7 rounded-full bg-[#E7F8EA] hover:bg-[#078B36] text-[#078B36] hover:text-white flex items-center justify-center transition-colors shrink-0"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>

            {/* Search Species */}
            <div className="relative">
              <Search className="w-4 h-4 text-[#078B36] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={localSearch}
                onChange={(e) => {
                  setLocalSearch(e.target.value)
                  setPage(1)
                }}
                placeholder="Search species..."
                aria-label="Search species care templates"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-stone-200/90 text-xs text-stone-800 placeholder:text-stone-500 focus:outline-none focus:border-[#078B36]"
              />
            </div>

            {/* Species List */}
            <div className="space-y-1.5">
              {paginatedSpecies.length === 0 ? (
                <div className="py-8 px-3 text-center rounded-xl bg-stone-50/70 border border-stone-100">
                  <p className="text-xs font-bold text-stone-700">No species found</p>
                </div>
              ) : (
                paginatedSpecies.map((sp) => {
                  const isSelected = selectedSpecies?.id === sp.id
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => handleSelectSpecies(sp.id)}
                      aria-current={isSelected ? 'true' : undefined}
                      className={`group w-full text-left p-2 rounded-xl flex items-center justify-between gap-2.5 transition-colors ${
                        isSelected
                          ? 'bg-[#E7F8EA]'
                          : 'bg-white hover:bg-[#F5FBF6]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={sp.defaultImage}
                          alt={sp.commonName}
                          referrerPolicy="no-referrer"
                          className="w-[62px] h-[44px] rounded-xl object-cover border border-stone-200/70 bg-stone-100 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-extrabold text-stone-900 leading-tight truncate">
                            {sp.commonName}
                          </p>
                          <p className="text-xs italic text-stone-600 truncate mt-0.5">
                            {sp.scientificName}
                          </p>
                        </div>
                      </div>

                      <ChevronRight
                        className={`w-4 h-4 stroke-[2.3] shrink-0 transition-transform ${
                          isSelected
                            ? 'text-stone-900 translate-x-0.5'
                            : 'text-stone-700 group-hover:text-[#078B36] group-hover:translate-x-0.5'
                        }`}
                      />
                    </button>
                  )
                })
              )}
            </div>
          </div>

          {/* Centered Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Species templates pagination"
              className="pt-1 flex items-center justify-center gap-1.5"
            >
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage(currentPage - 1)}
                aria-label="Previous page"
                className="w-8 h-8 rounded-xl text-stone-800 hover:bg-stone-100 flex items-center justify-center disabled:opacity-35 disabled:pointer-events-none transition-colors"
              >
                <ChevronLeft className="w-4 h-4 stroke-[2.4]" />
              </button>

              {pageNumbers.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setPage(num)}
                  aria-current={num === currentPage ? 'page' : undefined}
                  className={`w-8 h-8 rounded-xl text-[13px] font-extrabold tabular-nums transition-colors ${
                    num === currentPage
                      ? 'bg-[#078B36] text-white shadow-xs'
                      : 'text-stone-800 hover:bg-[#EAF8EC] hover:text-[#078B36]'
                  }`}
                >
                  {num}
                </button>
              ))}

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(currentPage + 1)}
                aria-label="Next page"
                className="w-8 h-8 rounded-xl text-stone-800 hover:bg-stone-100 flex items-center justify-center disabled:opacity-35 disabled:pointer-events-none transition-colors"
              >
                <ChevronRight className="w-4 h-4 stroke-[2.4]" />
              </button>
            </nav>
          )}
        </section>

        {/* Right Panel: Selected Species Care Guide */}
        {selectedSpecies ? (
          <section
            ref={detailSectionRef}
            aria-label={`${selectedSpecies.commonName} care guide`}
            className="w-full bg-white rounded-2xl border border-[#E5ECE6] shadow-[0_2px_10px_rgba(15,23,42,0.04)] p-4 flex flex-col gap-3.5 min-w-0"
          >
            {/* 1. Selected Species Banner */}
            <div className="relative h-[112px] sm:h-[126px] rounded-2xl overflow-hidden bg-gradient-to-r from-[#134F10] via-[#1C6613] to-[#134A0E] flex items-center shrink-0">
              <div className="relative w-[38%] sm:w-[36%] h-full shrink-0">
                <img
                  src={selectedSpecies.bannerImage || selectedSpecies.defaultImage}
                  alt={selectedSpecies.commonName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 right-0 w-12 sm:w-16 bg-gradient-to-r from-transparent via-[#175912]/45 to-[#195E12]"
                />
              </div>

              <div
                aria-hidden="true"
                className="w-px h-14 bg-white/40 shrink-0 mx-3.5 sm:mx-4"
              />

              <div className="min-w-0 flex-1 pr-20 sm:pr-24">
                <h2 className="text-xl sm:text-[28px] font-extrabold text-white tracking-tight leading-tight truncate">
                  {selectedSpecies.commonName}
                </h2>
                <p className="text-xs sm:text-[15px] italic font-medium text-white/92 truncate mt-0.5">
                  {selectedSpecies.scientificName}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModalMode('edit')}
                className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 hover:bg-white text-[#078B36] text-[11px] font-bold shadow-xs transition-colors whitespace-nowrap"
              >
                <Pencil className="w-3 h-3" />
                <span>Edit</span>
              </button>
            </div>

            {careTemplate ? (
              <>
                {/* 2. Care Tasks & Enclosure Conditions Row */}
                <div className="grid grid-cols-1 md:grid-cols-[1.06fr_0.94fr] gap-3.5">
                  {/* Care Tasks */}
                  <div className="rounded-2xl border border-[#E5ECE6] bg-white shadow-[0_2px_8px_rgba(15,23,42,0.03)] overflow-hidden flex flex-col">
                    <div className="px-3.5 py-2.5 bg-[#F4F8F4] flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-[#078B36] text-white flex items-center justify-center shrink-0">
                        <CalendarCheck className="w-4 h-4" />
                      </div>
                      <h3 className="text-[15px] font-extrabold text-stone-900">Care Tasks</h3>
                    </div>

                    <div className="px-3.5 py-3 bg-white flex-1">
                      <ul className="space-y-2">
                        {careTemplate.careTasks.map((task) => (
                          <li
                            key={task.id}
                            className="flex items-center justify-between gap-2 text-[13px]"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                aria-hidden="true"
                                className="w-[18px] h-[18px] rounded-full bg-[#078B36] text-white flex items-center justify-center shrink-0"
                              >
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              </span>
                              <span className="font-semibold text-stone-900 truncate">
                                {task.label}
                              </span>
                            </div>

                            <span
                              className={`min-w-[68px] text-center px-2.5 py-0.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 ${frequencyBadgeClasses(
                                task.frequency,
                              )}`}
                            >
                              {task.frequency}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Enclosure Conditions (Temperature & Humidity Only) */}
                  <div className="rounded-2xl border border-[#E5ECE6] bg-white shadow-[0_2px_8px_rgba(15,23,42,0.03)] overflow-hidden flex flex-col">
                    <div className="px-3.5 py-2.5 bg-[#F4F8F4] flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-[#078B36] text-white flex items-center justify-center shrink-0">
                        <Thermometer className="w-4 h-4" />
                      </div>
                      <h3 className="text-[15px] font-extrabold text-stone-900">
                        Enclosure Conditions
                      </h3>
                    </div>

                    <div className="px-2 py-4 bg-white flex-1 flex items-center">
                      <div className="w-full grid grid-cols-2 divide-x divide-[#E8EFE9]">
                        <div className="px-3 text-center">
                          <p className="text-[13px] font-extrabold text-stone-900 mb-2">
                            Temperature
                          </p>
                          <div className="inline-block w-full max-w-[136px] py-2 px-3 rounded-full bg-white border border-[#E5ECE6] shadow-xs text-[15px] sm:text-base font-extrabold text-stone-900 tabular-nums whitespace-nowrap">
                            {careTemplate.enclosureConditions.temperatureRange}
                          </div>
                        </div>

                        <div className="px-3 text-center">
                          <p className="text-[13px] font-extrabold text-stone-900 mb-2">
                            Humidity
                          </p>
                          <div className="inline-block w-full max-w-[136px] py-2 px-3 rounded-full bg-white border border-[#E5ECE6] shadow-xs text-[15px] sm:text-base font-extrabold text-stone-900 tabular-nums whitespace-nowrap">
                            {careTemplate.enclosureConditions.humidityRange}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Feeding Guide */}
                <div className="rounded-2xl border border-[#E5ECE6] bg-white shadow-[0_2px_8px_rgba(15,23,42,0.03)] overflow-hidden flex-1 flex flex-col">
                  <div className="px-3.5 py-2.5 bg-[#F4F8F4] flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#078B36] text-white flex items-center justify-center shrink-0">
                      <Utensils className="w-4 h-4" />
                    </div>
                    <h3 className="text-[15px] font-extrabold text-stone-900">Feeding Guide</h3>
                  </div>

                  <div className="p-3 bg-white flex-1">
                    {/* Desktop & Tablet Compact Table */}
                    <div className="hidden sm:block overflow-x-auto">
                      <table className="w-full border-collapse text-center">
                        <thead>
                          <tr className="bg-[#E5F4E7] text-stone-900">
                            <th className="py-2 px-2.5 text-xs font-extrabold rounded-l-xl whitespace-nowrap">
                              Age Group
                            </th>
                            <th className="py-2 px-2.5 text-xs font-extrabold whitespace-nowrap">
                              Food
                            </th>
                            <th className="py-2 px-2.5 text-xs font-extrabold whitespace-nowrap">
                              Qty
                            </th>
                            <th className="py-2 px-2.5 text-xs font-extrabold whitespace-nowrap">
                              Days
                            </th>
                            <th className="py-2 px-2.5 text-xs font-extrabold whitespace-nowrap">
                              Supplement
                            </th>
                            <th className="py-2 px-2.5 text-xs font-extrabold whitespace-nowrap">
                              Qty
                            </th>
                            <th className="py-2 px-2.5 text-xs font-extrabold rounded-r-xl whitespace-nowrap">
                              Days
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EEF3EF]">
                          {careTemplate.feedingGuide.map((row) => (
                            <tr key={row.ageGroup} className="align-middle">
                              <td className="py-3 px-2">
                                <span className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-xl bg-[#E3F6E6] text-[#078B36] text-[13px] font-extrabold min-w-[70px]">
                                  {row.ageGroup}
                                </span>
                              </td>
                              <td className="py-3 px-2 text-[13px] font-semibold text-stone-900">
                                {row.foodName}
                              </td>
                              <td className="py-3 px-2 text-[13px] font-semibold text-stone-800 tabular-nums whitespace-nowrap">
                                {row.foodQuantity}
                              </td>
                              <td className="py-3 px-2 text-[13px] font-semibold text-stone-800 whitespace-nowrap">
                                {row.feedingDays}
                              </td>
                              <td className="py-3 px-2 text-[13px] font-semibold text-stone-900 whitespace-nowrap">
                                {row.supplementName}
                              </td>
                              <td className="py-3 px-2 text-[13px] font-semibold text-stone-800 tabular-nums whitespace-nowrap">
                                {row.supplementQuantity}
                              </td>
                              <td className="py-3 px-2 text-[13px] font-semibold text-stone-800 whitespace-nowrap">
                                {row.supplementDays}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Compact Cards */}
                    <div className="sm:hidden space-y-2">
                      {careTemplate.feedingGuide.map((row) => (
                        <div
                          key={row.ageGroup}
                          className="rounded-xl border border-stone-100 bg-[#FAFBF9] p-2.5 space-y-2"
                        >
                          <span className="inline-flex items-center px-3 py-1 rounded-xl bg-[#E3F6E6] text-[#078B36] text-xs font-extrabold">
                            {row.ageGroup}
                          </span>

                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="rounded-lg bg-white border border-stone-100 p-2">
                              <p className="text-[10.5px] font-bold text-stone-500">Food</p>
                              <p className="font-bold text-stone-900 mt-0.5">{row.foodName}</p>
                              <p className="text-[11px] text-stone-700 mt-0.5 tabular-nums">
                                {row.foodQuantity} · {row.feedingDays}
                              </p>
                            </div>

                            <div className="rounded-lg bg-white border border-stone-100 p-2">
                              <p className="text-[10.5px] font-bold text-stone-500">Supplement</p>
                              <p className="font-bold text-stone-900 mt-0.5">
                                {row.supplementName}
                              </p>
                              <p className="text-[11px] text-stone-700 mt-0.5 tabular-nums">
                                {row.supplementQuantity} · {row.supplementDays}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 rounded-2xl border border-[#E5ECE6] bg-[#FAFBF9] p-6 flex flex-col items-center justify-center text-center gap-2">
                <Layers className="w-6 h-6 text-[#078B36]" />
                <p className="text-sm font-bold text-stone-900">
                  No care template configured for {selectedSpecies.commonName}
                </p>
                <button
                  type="button"
                  onClick={() => setModalMode('edit')}
                  className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#078B36] hover:bg-[#06722C] text-white text-xs font-bold shadow-xs transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Configure Template</span>
                </button>
              </div>
            )}
          </section>
        ) : (
          <section className="w-full bg-white rounded-2xl border border-[#E5ECE6] shadow-xs p-6 flex flex-col items-center justify-center text-center">
            <Layers className="w-6 h-6 text-[#078B36] mb-1.5" />
            <p className="text-sm font-bold text-stone-800">No Care Template Selected</p>
          </section>
        )}
      </div>

      {modalMode && (
        <CareTemplateModal
          mode={modalMode}
          species={modalMode === 'edit' ? selectedSpecies : null}
          onClose={() => setModalMode(null)}
          onSaved={(saved) => void handleModalSaved(saved)}
        />
      )}
    </>
  )
}
