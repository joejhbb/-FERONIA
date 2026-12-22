import { useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Layers, List, PawPrint, Search, X } from 'lucide-react'
import AdminLayout from '../../../components/layout/AdminLayout'
import { AdminHeaderActions } from '../../../components/admin/AdminHeaderControls'
import { useAdminAnimals } from '../../../hooks/useAdminAnimals'
import type { AdminAnimalRecord, SpeciesRecord } from '../../../types/animal'
import type { AnimalRecord } from '../../../types/veterinary'
import AnimalSummaryCards from './components/AnimalSummaryCards'
import AnimalFiltersBar from './components/AnimalFiltersBar'
import AnimalTable from './components/AnimalTable'
import AnimalPagination from './components/AnimalPagination'
import AddAnimalsModal from './components/AddAnimalsModal'
import AnimalProfilePanel from './components/AnimalProfilePanel'
import SpeciesCareView from './components/SpeciesCareView'

type MainAnimalsTab = 'records' | 'species-care'

export default function AnimalsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const highlightedId = searchParams.get('highlight')

  const {
    animals,
    filteredAnimals,
    paginatedAnimals,
    speciesList,
    loading,
    error,
    filters,
    sortField,
    sortDirection,
    page,
    pageSize,
    totalFiltered,
    totalPages,
    summary,
    speciesFilterOptions,
    facilityFilterOptions,
    enclosureFilterOptions,
    setPage,
    updateFilter,
    resetFilters,
    toggleSort,
    refresh,
  } = useAdminAnimals()

  const [mainTab, setMainTab] = useState<MainAnimalsTab>('records')
  const [selectedAnimalId, setSelectedAnimalId] = useState<string | null>(null)
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [localSpeciesExtras, setLocalSpeciesExtras] = useState<SpeciesRecord[]>([])
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const detailPanelRef = useRef<HTMLDivElement>(null)

  const mergedSpeciesList = useMemo(() => {
    const seen = new Set(speciesList.map((s) => s.id))
    const extras = localSpeciesExtras.filter((s) => !seen.has(s.id))
    return [...speciesList, ...extras]
  }, [speciesList, localSpeciesExtras])

  const headerLookupAnimals: AnimalRecord[] = useMemo(
    () =>
      animals.map((a) => ({
        id: a.id,
        name: a.name || a.id,
        species: a.species,
        speciesType: a.speciesTags[0] ?? 'Wildlife',
        gender: a.sex === 'Female' ? 'Female' : 'Male',
        enclosureId: a.enclosureId,
        status:
          a.healthStatus === 'Injured' ||
          a.healthStatus === 'Under Observation' ||
          a.healthStatus === 'Under Treatment' ||
          a.healthStatus === 'Quarantine'
            ? a.healthStatus
            : 'Healthy',
        image: a.image,
        archived: a.archived,
        age: a.lifeStage,
      })),
    [animals],
  )

  const effectiveSearchValue = highlightedId && !filters.search ? highlightedId : filters.search

  const handleSearchChange = (value: string) => {
    if (highlightedId) {
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('highlight')
      setSearchParams(nextParams, { replace: true })
    }
    updateFilter('search', value)
  }

  const displayedAnimals = useMemo(() => {
    if (!highlightedId || filters.search) return paginatedAnimals
    const q = highlightedId.trim().toLowerCase()
    return animals.filter(
      (a) =>
        a.id.toLowerCase().includes(q) ||
        a.species.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q),
    )
  }, [highlightedId, filters.search, paginatedAnimals, animals])

  const activeAnimal = useMemo(() => {
    if (selectedAnimalId) {
      const exact = animals.find(
        (a) => a.id.toUpperCase() === selectedAnimalId.toUpperCase(),
      )
      if (exact) return exact
    }
    if (highlightedId) {
      const highlightedMatch = animals.find(
        (a) => a.id.toUpperCase() === highlightedId.toUpperCase(),
      )
      if (highlightedMatch) return highlightedMatch
    }
    return displayedAnimals[0] ?? filteredAnimals[0] ?? null
  }, [selectedAnimalId, highlightedId, animals, displayedAnimals, filteredAnimals])

  const handleSelectAnimalRow = (animal: AdminAnimalRecord) => {
    setSelectedAnimalId(animal.id)
    if (window.innerWidth < 1280) {
      detailPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const handleRegistered = async (created: AdminAnimalRecord[]) => {
    setAddModalOpen(false)
    await refresh()
    if (created[0]) {
      setMainTab('records')
      setSelectedAnimalId(created[0].id)
    }
    const idsText = created.map((c) => c.id).join(', ')
    setToastMessage(
      `Registered ${created.length} animal${created.length === 1 ? '' : 's'}: ${idsText}`,
    )
  }

  const mainTabsBar = (
    <div
      role="tablist"
      aria-label="Animals module views"
      className="grid grid-cols-2 sm:inline-flex items-center gap-1.5 sm:gap-2"
    >
      <button
        type="button"
        role="tab"
        aria-selected={mainTab === 'records'}
        onClick={() => setMainTab('records')}
        className={`inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-[13px] font-bold transition-colors whitespace-nowrap shrink-0 ${
          mainTab === 'records'
            ? 'bg-[#078B36] text-white shadow-xs'
            : 'bg-white border border-[#E5ECE6] text-stone-800 hover:bg-[#EFFAF0] hover:text-[#078B36]'
        }`}
      >
        <List className="w-4 h-4 shrink-0" />
        <span>Animal Records</span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={mainTab === 'species-care'}
        onClick={() => setMainTab('species-care')}
        className={`inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-[13px] font-bold transition-colors whitespace-nowrap shrink-0 ${
          mainTab === 'species-care'
            ? 'bg-[#078B36] text-white shadow-xs'
            : 'bg-white border border-[#E5ECE6] text-stone-800 hover:bg-[#EFFAF0] hover:text-[#078B36]'
        }`}
      >
        <Layers className="w-4 h-4 shrink-0" />
        <span>Species-Based Care</span>
      </button>
    </div>
  )

  return (
    <AdminLayout
      animals={headerLookupAnimals}
      onSelectLookup={(target) => {
        if (target.kind === 'animal') {
          setMainTab('records')
          setSelectedAnimalId(target.id)
        } else if (target.kind === 'facility') {
          navigate(`/admin/facilities/${encodeURIComponent(target.id)}`)
        } else {
          navigate('/admin/facilities')
        }
      }}
    >
      <div className="space-y-3.5">
        {/* Top Row: Animals Heading on Left + Search & Utility Actions on Right */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#DCFCE7] text-[#078B36] flex items-center justify-center shrink-0">
              <PawPrint className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-stone-900 leading-tight">
                Animals
              </h1>
              <p className="text-xs text-[#1E3A8A]/85 font-semibold truncate">
                {mainTab === 'species-care'
                  ? 'Manage animal records, care templates, and information.'
                  : 'Manage animal records and care information.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 lg:justify-end">
            <div className="relative flex-1 lg:flex-initial lg:w-72 xl:w-80">
              <Search className="w-4 h-4 text-[#078B36] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={effectiveSearchValue}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder={
                  mainTab === 'species-care'
                    ? 'Search ID, name, or species...'
                    : 'Search animal (ID, species, or enclosure)...'
                }
                className="w-full pl-9 pr-4 py-2 rounded-full bg-white border border-stone-200/90 text-xs sm:text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#078B36] shadow-2xs"
              />
            </div>

            <div className="hidden lg:block shrink-0">
              <AdminHeaderActions
                variant="minimal"
                animals={headerLookupAnimals}
                onSelectLookup={(target) => {
                  if (target.kind === 'animal') {
                    setMainTab('records')
                    setSelectedAnimalId(target.id)
                  }
                }}
              />
            </div>
          </div>
        </div>

        {/* Success Toast */}
        {toastMessage && (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-[#DCFCE7] border border-[#BBF7D0] text-xs font-semibold text-[#15803D]">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toastMessage}</span>
            </span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              aria-label="Dismiss notification"
              className="p-1 rounded-lg hover:bg-emerald-100/70"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Highlight Banner when navigated from QR scan */}
        {highlightedId && !filters.search && (
          <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-[#15803D] font-medium">
            <span>Showing search result for ID: {highlightedId}</span>
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              className="font-bold hover:underline"
            >
              Show All
            </button>
          </div>
        )}

        {/* Main Workspace Content */}
        {mainTab === 'species-care' ? (
          <div className="space-y-3.5">
            <div>{mainTabsBar}</div>
            <SpeciesCareView
              speciesList={mergedSpeciesList}
              globalSearchQuery={effectiveSearchValue}
              onSpeciesSaved={async (saved, isNew) => {
                if (isNew) {
                  setLocalSpeciesExtras((prev) => [...prev, saved])
                }
                await refresh()
                setToastMessage(
                  isNew
                    ? `Created care template for ${saved.commonName}.`
                    : `Updated care template for ${saved.commonName}.`,
                )
              }}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.25fr)_minmax(400px,1fr)] gap-4 items-stretch">
            {/* Left Column: Main Tabs, Summary Cards, Compact Filters, Records Table Card */}
            <div className="space-y-3 min-w-0">
              {mainTabsBar}

              <AnimalSummaryCards
                total={summary.total}
                assigned={summary.assigned}
                unassigned={summary.unassigned}
                activeStatus={filters.status}
                onSelectStatus={(status) => updateFilter('status', status)}
              />

              <AnimalFiltersBar
                filters={filters}
                facilityOptions={facilityFilterOptions}
                enclosureOptions={enclosureFilterOptions}
                speciesOptions={speciesFilterOptions}
                onUpdateFilter={updateFilter}
                onResetFilters={resetFilters}
                onOpenAddModal={() => setAddModalOpen(true)}
              />

              {/* Single-Elevation Table + Pagination Card */}
              <div className="bg-white rounded-2xl border border-[#E5ECE6] shadow-xs overflow-hidden">
                {loading ? (
                  <div className="px-6 py-12 text-center text-xs font-medium text-stone-500">
                    Loading animal records...
                  </div>
                ) : error ? (
                  <div className="p-4 bg-rose-50/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <p className="text-xs font-medium text-rose-700">{error}</p>
                    <button
                      type="button"
                      onClick={() => void refresh()}
                      className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100/50 self-start"
                    >
                      Retry
                    </button>
                  </div>
                ) : (
                  <>
                    <AnimalTable
                      animals={displayedAnimals}
                      sortField={sortField}
                      sortDirection={sortDirection}
                      selectedAnimalId={activeAnimal?.id ?? null}
                      highlightedId={highlightedId}
                      onSort={toggleSort}
                      onSelectAnimal={handleSelectAnimalRow}
                    />

                    {!highlightedId && (
                      <AnimalPagination
                        page={page}
                        pageSize={pageSize}
                        totalItems={totalFiltered}
                        totalPages={totalPages}
                        onPageChange={setPage}
                      />
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Right Column: Selected Animal Details Panel */}
            <div ref={detailPanelRef} className="flex flex-col">
              <AnimalProfilePanel
                animal={activeAnimal}
                speciesList={mergedSpeciesList}
                onAnimalUpdated={async (updated) => {
                  setSelectedAnimalId(updated.id)
                  await refresh()
                }}
                onSelectAnimalId={(id) => setSelectedAnimalId(id)}
                onBreadcrumbReset={() => {
                  resetFilters()
                  setSelectedAnimalId(null)
                }}
              />
            </div>
          </div>
        )}
      </div>

      {addModalOpen && (
        <AddAnimalsModal
          speciesList={mergedSpeciesList}
          onSpeciesAdded={(createdSpecies) =>
            setLocalSpeciesExtras((prev) => [...prev, createdSpecies])
          }
          onClose={() => setAddModalOpen(false)}
          onRegistered={(created) => void handleRegistered(created)}
        />
      )}
    </AdminLayout>
  )
}
