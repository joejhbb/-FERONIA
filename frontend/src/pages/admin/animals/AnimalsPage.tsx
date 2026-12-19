import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle2, PawPrint, Search, X } from 'lucide-react'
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

export default function AnimalsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const highlightedId = searchParams.get('highlight')

  const {
    animals,
    filteredAnimals,
    paginatedAnimals,
    speciesList,
    enclosures,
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

  const [selectedAnimalId, setSelectedAnimalId] = useState<string | null>(null)
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [localSpeciesExtras, setLocalSpeciesExtras] = useState<SpeciesRecord[]>([])
  const [toastMessage, setToastMessage] = useState<string | null>(null)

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

  const handleRegistered = async (created: AdminAnimalRecord[]) => {
    setAddModalOpen(false)
    await refresh()
    if (created[0]) {
      setSelectedAnimalId(created[0].id)
    }
    const idsText = created.map((c) => c.id).join(', ')
    setToastMessage(
      `Registered ${created.length} animal${created.length === 1 ? '' : 's'}: ${idsText}`,
    )
  }

  return (
    <AdminLayout
      animals={headerLookupAnimals}
      onSelectLookup={(target) => {
        if (target.kind === 'animal') {
          setSelectedAnimalId(target.id)
        } else if (target.kind === 'facility') {
          navigate(`/admin/facilities/${encodeURIComponent(target.id)}`)
        } else {
          navigate('/admin/facilities')
        }
      }}
    >
      <div className="space-y-3.5">
        {/* Top Utility Bar: Search + QR Scanner + Notifications + Profile */}
        <div className="flex items-center justify-between lg:justify-end gap-2.5">
          <div className="relative flex-1 lg:flex-initial lg:w-72 xl:w-80">
            <Search className="w-4 h-4 text-[#1E3A8A]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={effectiveSearchValue}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search ID, name, or species..."
              className="w-full pl-9 pr-4 py-2 rounded-full bg-white border border-stone-200/90 text-xs sm:text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#15803D] shadow-2xs"
            />
          </div>

          <div className="hidden lg:block shrink-0">
            <AdminHeaderActions
              animals={headerLookupAnimals}
              onSelectLookup={(target) => {
                if (target.kind === 'animal') {
                  setSelectedAnimalId(target.id)
                }
              }}
            />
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

        {/* Two-Column Split Workspace */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.42fr)_minmax(360px,1fr)] gap-4 items-stretch xl:min-h-[calc(100vh-6.75rem)]">
          {/* Left Panel: Animals List & Summary */}
          <section className="bg-white rounded-2xl border border-[#E5ECE6] shadow-xs p-4 sm:p-5 flex flex-col gap-4 h-full">
            {/* Section Title inside card */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
                <PawPrint className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h1 className="font-sora text-lg sm:text-xl font-extrabold tracking-tight text-stone-900 leading-tight">
                  Animals
                </h1>
                <p className="text-xs text-[#15803D] font-medium">
                  Manage animal records and history.
                </p>
              </div>
            </div>

            {/* 3 Compact Summary Cards (Total, Assigned, Unassigned) */}
            <AnimalSummaryCards
              total={summary.total}
              assigned={summary.assigned}
              unassigned={summary.unassigned}
              activeStatus={filters.status}
              onSelectStatus={(status) => updateFilter('status', status)}
            />

            {/* Filters + Add Animal CTA */}
            <AnimalFiltersBar
              filters={filters}
              facilityOptions={facilityFilterOptions}
              enclosureOptions={enclosureFilterOptions}
              speciesOptions={speciesFilterOptions}
              onUpdateFilter={updateFilter}
              onResetFilters={resetFilters}
              onOpenAddModal={() => setAddModalOpen(true)}
            />

            {/* Loading / Error / Table */}
            {loading ? (
              <div className="flex-1 flex items-center justify-center rounded-xl border border-stone-200/80 p-8 text-center text-xs font-medium text-stone-500">
                Loading animal registry...
              </div>
            ) : error ? (
              <div className="bg-rose-50 rounded-xl border border-rose-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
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
              <div className="flex-1 flex flex-col justify-between gap-3">
                <AnimalTable
                  animals={displayedAnimals}
                  sortField={sortField}
                  sortDirection={sortDirection}
                  selectedAnimalId={activeAnimal?.id ?? null}
                  highlightedId={highlightedId}
                  onSort={toggleSort}
                  onSelectAnimal={(animal) => setSelectedAnimalId(animal.id)}
                />

                {!highlightedId && (
                  <div className="mt-auto">
                    <AnimalPagination
                      page={page}
                      pageSize={pageSize}
                      totalItems={totalFiltered}
                      totalPages={totalPages}
                      onPageChange={setPage}
                    />
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Right Panel: Selected Animal Profile */}
          <AnimalProfilePanel
            animal={activeAnimal}
            speciesList={mergedSpeciesList}
            enclosures={enclosures}
            onAnimalUpdated={async (updated) => {
              setSelectedAnimalId(updated.id)
              await refresh()
            }}
            onSelectAnimalId={(id) => setSelectedAnimalId(id)}
          />
        </div>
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
