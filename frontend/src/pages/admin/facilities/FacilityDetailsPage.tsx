import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  MapPin,
  PawPrint,
  Pencil,
  Plus,
  RefreshCw,
} from 'lucide-react'
import AdminLayout from '../../../components/layout/AdminLayout'
import { AdminHeaderActions } from '../../../components/admin/AdminHeaderControls'
import {
  fetchEnclosuresByFacility,
  fetchFacilities,
  updateFacility,
} from '../../../services/facilityService'
import {
  createEnclosure,
  fetchAllEnclosures,
  generateNextEnclosureCode,
  updateEnclosure,
} from '../../../services/enclosureService'
import { fetchFacilityAnimals } from '../../../services/animalAssignmentService'
import type { FacilityAnimalRecord } from '../../../types/animal'
import type {
  CreateEnclosurePayload,
  EnrichedEnclosure,
  UpdateEnclosurePayload,
} from '../../../types/enclosure'
import type { EnrichedFacility, UpdateFacilityPayload } from '../../../types/facility'
import AddEnclosureModal from './components/AddEnclosureModal'
import EditEnclosureModal from './components/EditEnclosureModal'
import EnclosureCard from './components/EnclosureCard'
import EnclosureQuickView from './components/EnclosureQuickView'
import FacilityFormModal from './components/FacilityFormModal'
import GenerateEnclosureQR from './components/GenerateEnclosureQR'
import OccupancyRing from './components/OccupancyRing'

const ENCLOSURES_PER_PAGE = 4

export default function FacilityDetailsPage() {
  const { facilityId } = useParams<{ facilityId: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const enclosureParam = searchParams.get('enclosure')
  const highlightId = searchParams.get('highlight')

  const [facilities, setFacilities] = useState<EnrichedFacility[]>([])
  const [enclosures, setEnclosures] = useState<EnrichedEnclosure[]>([])
  const [allEnclosures, setAllEnclosures] = useState<EnrichedEnclosure[]>([])
  const [animals, setAnimals] = useState<FacilityAnimalRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [failedFacilityImgUrl, setFailedFacilityImgUrl] = useState<string | null>(null)

  const [pageSelection, setPageSelection] = useState<{
    facilityId?: string
    page: number
  } | null>(null)
  const [editFacilityOpen, setEditFacilityOpen] = useState(false)
  const [addEnclosureOpen, setAddEnclosureOpen] = useState(false)
  const [selectedQuickViewId, setSelectedQuickViewId] = useState<string | null>(enclosureParam)
  const [qrEnclosureId, setQrEnclosureId] = useState<string | null>(null)
  const [editEnclosureId, setEditEnclosureId] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    if (!facilityId) return
    setError(null)
    try {
      const [facList, facEnclosures, everyEnclosure, facAnimals] = await Promise.all([
        fetchFacilities(),
        fetchEnclosuresByFacility(facilityId),
        fetchAllEnclosures(),
        fetchFacilityAnimals(),
      ])
      setFacilities(Array.isArray(facList) ? facList : [])
      setEnclosures(Array.isArray(facEnclosures) ? facEnclosures : [])
      setAllEnclosures(Array.isArray(everyEnclosure) ? everyEnclosure : [])
      setAnimals(Array.isArray(facAnimals) ? facAnimals : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load facility details.')
    } finally {
      setLoading(false)
    }
  }, [facilityId])

  useEffect(() => {
    if (!facilityId) return
    let active = true
    let retryTimer: number | undefined

    const loadInitial = async (attempt = 0) => {
      try {
        const [facList, facEnclosures, everyEnclosure, facAnimals] = await Promise.all([
          fetchFacilities(),
          fetchEnclosuresByFacility(facilityId),
          fetchAllEnclosures(),
          fetchFacilityAnimals(),
        ])
        if (!active) return
        setError(null)
        setFacilities(Array.isArray(facList) ? facList : [])
        setEnclosures(Array.isArray(facEnclosures) ? facEnclosures : [])
        setAllEnclosures(Array.isArray(everyEnclosure) ? everyEnclosure : [])
        setAnimals(Array.isArray(facAnimals) ? facAnimals : [])
        setLoading(false)
      } catch (err) {
        if (!active) return
        if (attempt < 1) {
          retryTimer = window.setTimeout(() => {
            if (active) void loadInitial(attempt + 1)
          }, 700)
          return
        }
        setError(err instanceof Error ? err.message : 'Unable to load facility details.')
        setLoading(false)
      }
    }

    void loadInitial()

    return () => {
      active = false
      if (retryTimer !== undefined) {
        window.clearTimeout(retryTimer)
      }
    }
  }, [facilityId])

  const facility = useMemo(
    () => facilities.find((f) => f.id === facilityId) ?? null,
    [facilities, facilityId],
  )

  const computedStats = useMemo(() => {
    const totalAnimals = enclosures.reduce((sum, e) => sum + (e.assignedCount || 0), 0)
    const totalEnclosures = enclosures.length
    const totalCapacity = enclosures.reduce((sum, e) => sum + (e.capacity || 0), 0)
    const occupancyPercent =
      totalCapacity > 0
        ? Math.min(100, Math.round((totalAnimals / totalCapacity) * 100))
        : (facility?.occupancyPercent ?? 0)
    return {
      totalAnimals: enclosures.length > 0 ? totalAnimals : (facility?.totalAnimals ?? 0),
      totalEnclosures: enclosures.length > 0 ? totalEnclosures : (facility?.totalEnclosures ?? 0),
      occupancyPercent,
    }
  }, [enclosures, facility])

  // Conditional pagination: ONLY shown when enclosures.length > 4
  const totalPages = Math.ceil(enclosures.length / ENCLOSURES_PER_PAGE)
  const showPagination = enclosures.length > ENCLOSURES_PER_PAGE

  const requestedPage = useMemo(() => {
    if (pageSelection && pageSelection.facilityId === facilityId) {
      return pageSelection.page
    }
    const targetId = highlightId || enclosureParam
    if (targetId && enclosures.length > ENCLOSURES_PER_PAGE) {
      const idx = enclosures.findIndex((e) => e.id === targetId)
      if (idx >= 0) return Math.floor(idx / ENCLOSURES_PER_PAGE) + 1
    }
    return 1
  }, [pageSelection, facilityId, highlightId, enclosureParam, enclosures])

  const safePage = totalPages > 0 ? Math.min(requestedPage, totalPages) : 1
  const setCurrentPage = (updater: number | ((prev: number) => number)) => {
    const next = typeof updater === 'function' ? updater(safePage) : updater
    setPageSelection({ facilityId, page: next })
  }

  const visibleEnclosures = useMemo(() => {
    if (!showPagination) return enclosures
    const start = (safePage - 1) * ENCLOSURES_PER_PAGE
    return enclosures.slice(start, start + ENCLOSURES_PER_PAGE)
  }, [enclosures, showPagination, safePage])

  const activeQuickViewEnclosure = useMemo(
    () => enclosures.find((e) => e.id === selectedQuickViewId) ?? null,
    [enclosures, selectedQuickViewId],
  )

  const qrEnclosure = useMemo(
    () => enclosures.find((e) => e.id === qrEnclosureId) ?? null,
    [enclosures, qrEnclosureId],
  )

  const editEnclosure = useMemo(
    () => enclosures.find((e) => e.id === editEnclosureId) ?? null,
    [enclosures, editEnclosureId],
  )

  const handleCloseQuickView = () => {
    setSelectedQuickViewId(null)
    if (enclosureParam) {
      searchParams.delete('enclosure')
      setSearchParams(searchParams, { replace: true })
    }
  }

  const handleUpdateFacility = async (payload: UpdateFacilityPayload) => {
    if (!facility) return
    await updateFacility(facility.id, payload)
    await loadData()
  }

  const handleCreateEnclosure = async (payload: CreateEnclosurePayload) => {
    await createEnclosure(payload)
    await loadData()
  }

  const handleUpdateEnclosure = async (enclosureId: string, updates: UpdateEnclosurePayload) => {
    await updateEnclosure(enclosureId, updates)
    await loadData()
  }

  return (
    <AdminLayout animals={[]}>
      <div className="lg:min-h-[calc(100vh-3rem)] flex flex-col">
        {/* Top Breadcrumb Navigation & Header Action Icons */}
        <header className="flex items-center justify-between gap-3 mb-4">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <Link
              to="/admin/facilities"
              className="inline-flex items-center gap-1 text-[13.5px] sm:text-[15px] font-semibold text-[#1F2937] hover:text-[#15803D] transition-colors shrink-0"
            >
              <ChevronLeft className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              <span>Facilities</span>
            </Link>
            <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" aria-hidden="true" />
            <span className="text-[13.5px] sm:text-[15px] font-extrabold text-[#111827] truncate">
              {facility?.name ?? facilityId}
            </span>
          </nav>

          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <AdminHeaderActions />
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="mb-4 bg-[#FEF2F2] border border-[#FECACA] rounded-2xl p-4 flex items-center justify-between gap-3"
          >
            <p className="text-xs sm:text-sm font-medium text-[#DC2626]">{error}</p>
            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {loading && !facility ? (
          <div className="space-y-4">
            <div className="h-40 rounded-2xl bg-white border border-[#ECEFEF] animate-pulse" />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-32 rounded-2xl bg-white border border-[#ECEFEF] animate-pulse"
                />
              ))}
            </div>
          </div>
        ) : !facility ? (
          <div className="bg-white rounded-2xl border border-[#ECEFEF] p-8 text-center">
            <p className="text-base font-extrabold text-[#111827]">Facility not found</p>
            <p className="text-xs text-[#6B7280] mt-1">
              The requested facility record could not be located.
            </p>
            <Link
              to="/admin/facilities"
              className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 rounded-xl bg-[#15803D] text-white text-xs font-bold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Facilities
            </Link>
          </div>
        ) : (
          <>
            {/* Facility Header Overview Card */}
            <section
              aria-label="Facility overview"
              className="bg-white rounded-2xl border border-[#ECEFEF] shadow-[0_2px_8px_rgba(15,23,42,0.03)] p-4 sm:p-5 lg:p-6 mb-5 lg:mb-6"
            >
              <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
                {/* Facility Photo on Left */}
                {!facility.image || failedFacilityImgUrl === facility.image ? (
                  <div className="w-full sm:w-64 lg:w-72 h-40 sm:h-40 lg:h-44 rounded-xl bg-[#EEF9F0] border border-[#DCFCE7] flex items-center justify-center text-[#15803D] shrink-0">
                    <Building2 className="w-10 h-10" />
                  </div>
                ) : (
                  <img
                    src={facility.image}
                    alt={facility.name}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedFacilityImgUrl(facility.image)}
                    className="w-full sm:w-64 lg:w-72 h-40 sm:h-40 lg:h-44 rounded-xl object-cover border border-[#E5E7EB]/70 bg-[#F7F9F7] shrink-0"
                  />
                )}

                {/* Facility Name, Location, Edit Button & 3 Statistics */}
                <div className="flex-1 min-w-0 flex flex-col justify-between gap-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h1 className="text-[20px] sm:text-[24px] font-extrabold text-[#111827] tracking-tight leading-tight">
                        {facility.name}
                      </h1>
                      <p className="inline-flex items-center gap-1.5 text-[13px] sm:text-[14px] font-medium text-[#374151] mt-1">
                        <MapPin className="w-4 h-4 text-[#15803D] shrink-0" />
                        <span className="truncate">
                          {facility.shortDescription || facility.address}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setEditFacilityOpen(true)}
                      aria-label="Edit Facility"
                      className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-full border border-[#E5E7EB] bg-white hover:bg-[#F0FDF4] hover:border-[#15803D]/40 text-[12.5px] sm:text-[13px] font-bold text-[#111827] hover:text-[#15803D] shadow-2xs transition-colors shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit Facility</span>
                    </button>
                  </div>

                  {/* Three Facility Statistics with Clean Separators */}
                  <div className="grid grid-cols-3 divide-x divide-[#F3F4F6] pt-3 border-t border-[#F3F4F6]">
                    <div className="flex items-center gap-2.5 sm:gap-3 pr-2 sm:pr-4">
                      <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
                        <PawPrint className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <div className="min-w-0 leading-tight">
                        <span className="block text-[18px] sm:text-[23px] font-extrabold text-[#111827] tabular-nums leading-none">
                          {computedStats.totalAnimals}
                        </span>
                        <span className="block text-[11px] sm:text-[12px] font-medium text-[#4B5563] mt-1 truncate">
                          Animals
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 sm:gap-3 px-2.5 sm:px-5">
                      <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
                        <LayoutGrid className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <div className="min-w-0 leading-tight">
                        <span className="block text-[18px] sm:text-[23px] font-extrabold text-[#111827] tabular-nums leading-none">
                          {computedStats.totalEnclosures}
                        </span>
                        <span className="block text-[11px] sm:text-[12px] font-medium text-[#4B5563] mt-1 truncate">
                          Enclosures
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 sm:gap-3 pl-2.5 sm:pl-5">
                      <OccupancyRing
                        percent={computedStats.occupancyPercent}
                        size={40}
                        strokeWidth={4.8}
                      />
                      <div className="min-w-0 leading-tight">
                        <span className="block text-[18px] sm:text-[23px] font-extrabold text-[#111827] tabular-nums leading-none">
                          {computedStats.occupancyPercent}%
                        </span>
                        <span className="block text-[11px] sm:text-[12px] font-medium text-[#4B5563] mt-1 truncate">
                          Occupancy
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Enclosures Section */}
            <section aria-label="Facility enclosures" className="flex-1 flex flex-col">
              {/* Section Header Bar: Enclosures (N) tab + Add Enclosure button */}
              <div className="flex items-end justify-between gap-3 border-b border-[#ECEFEF] mb-4">
                <div className="inline-flex items-center gap-2.5 bg-white px-4 py-2.5 rounded-t-xl border border-[#ECEFEF] border-b-[3px] border-b-[#15803D] -mb-px shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
                  <LayoutGrid className="w-5 h-5 text-[#15803D] shrink-0" />
                  <h2 className="text-[15.5px] sm:text-[17px] font-extrabold text-[#111827] leading-tight tabular-nums">
                    Enclosures ({enclosures.length})
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setAddEnclosureOpen(true)}
                  aria-label="Add Enclosure"
                  className="mb-2 inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-5 py-2.5 rounded-full bg-[#15803D] hover:bg-[#166534] text-white text-[13px] sm:text-[13.5px] font-bold shadow-xs transition-colors shrink-0"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Add Enclosure</span>
                </button>
              </div>

              {enclosures.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#ECEFEF] p-10 text-center flex-1 flex flex-col items-center justify-center">
                  <p className="text-sm font-extrabold text-[#111827]">
                    No enclosures registered under this facility yet
                  </p>
                  <p className="text-xs font-medium text-[#6B7280] mt-1">
                    Click &ldquo;+ Add Enclosure&rdquo; to create the first enclosure here.
                  </p>
                </div>
              ) : (
                <>
                  {/* 2-Column Grid on Desktop, 1 Card per Row on Mobile */}
                  <div
                    className={`grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 ${
                      visibleEnclosures.length > 2
                        ? 'lg:flex-1 lg:auto-rows-fr'
                        : 'lg:auto-rows-[minmax(190px,220px)]'
                    }`}
                  >
                    {visibleEnclosures.map((enclosure) => (
                      <EnclosureCard
                        key={enclosure.id}
                        enclosure={enclosure}
                        highlighted={highlightId === enclosure.id}
                        onOpenQuickView={(enc) => setSelectedQuickViewId(enc.id)}
                        onGenerateQr={(enc) => setQrEnclosureId(enc.id)}
                        onEdit={(enc) => setEditEnclosureId(enc.id)}
                      />
                    ))}
                  </div>

                  {/* Conditional Pagination: Rendered ONLY when enclosures.length > 4 */}
                  {showPagination && (
                    <nav
                      aria-label="Enclosures pagination"
                      className="mt-5 flex items-center justify-center gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={safePage <= 1}
                        aria-label="Previous page"
                        className="w-9 h-9 rounded-xl border border-[#E5E7EB] bg-white text-[#1F2937] hover:bg-[#F0FDF4] hover:border-[#15803D]/40 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => {
                        const isActive = pageNum === safePage
                        return (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => setCurrentPage(pageNum)}
                            aria-current={isActive ? 'page' : undefined}
                            className={`w-9 h-9 rounded-xl border text-xs sm:text-sm font-bold tabular-nums transition-colors ${
                              isActive
                                ? 'bg-[#15803D] border-[#15803D] text-white shadow-xs'
                                : 'bg-white border-[#E5E7EB] text-[#1F2937] hover:bg-[#F0FDF4] hover:border-[#15803D]/40'
                            }`}
                          >
                            {pageNum}
                          </button>
                        )
                      })}

                      <button
                        type="button"
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        disabled={safePage >= totalPages}
                        aria-label="Next page"
                        className="w-9 h-9 rounded-xl border border-[#E5E7EB] bg-white text-[#1F2937] hover:bg-[#F0FDF4] hover:border-[#15803D]/40 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </nav>
                  )}
                </>
              )}
            </section>
          </>
        )}

        {/* Centered Enclosure Quick View Modal */}
        {activeQuickViewEnclosure && (
          <EnclosureQuickView
            enclosure={activeQuickViewEnclosure}
            animals={animals}
            facilities={facilities}
            allEnclosures={allEnclosures}
            onClose={handleCloseQuickView}
            onRefresh={loadData}
          />
        )}

        {/* Generate Enclosure QR Modal */}
        {qrEnclosure && (
          <GenerateEnclosureQR
            enclosure={qrEnclosure}
            onClose={() => setQrEnclosureId(null)}
          />
        )}

        {/* Edit Enclosure Modal */}
        {editEnclosure && (
          <EditEnclosureModal
            enclosure={editEnclosure}
            onClose={() => setEditEnclosureId(null)}
            onSave={handleUpdateEnclosure}
          />
        )}

        {/* Add Enclosure Modal */}
        {addEnclosureOpen && facility && (
          <AddEnclosureModal
            facility={facility}
            suggestedId={generateNextEnclosureCode(allEnclosures)}
            existingIds={allEnclosures.map((e) => e.id)}
            onClose={() => setAddEnclosureOpen(false)}
            onCreate={handleCreateEnclosure}
          />
        )}

        {/* Edit Facility Modal */}
        {editFacilityOpen && facility && (
          <FacilityFormModal
            mode="edit"
            facility={facility}
            onClose={() => setEditFacilityOpen(false)}
            onSubmit={handleUpdateFacility}
          />
        )}
      </div>
    </AdminLayout>
  )
}
