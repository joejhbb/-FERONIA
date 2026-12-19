import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Home,
  LayoutGrid,
  MapPin,
  PawPrint,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import AdminLayout from '../../../components/layout/AdminLayout'
import { AdminHeaderActions } from '../../../components/admin/AdminHeaderControls'
import { createFacility, fetchFacilities } from '../../../services/facilityService'
import type { CreateFacilityPayload, EnrichedFacility } from '../../../types/facility'
import FacilityCard from './components/FacilityCard'
import FacilityFormModal from './components/FacilityFormModal'
import OccupancyRing from './components/OccupancyRing'

export default function FacilitiesPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const highlightId = searchParams.get('highlight')

  const [facilities, setFacilities] = useState<EnrichedFacility[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [addModalOpen, setAddModalOpen] = useState(false)

  const reloadFacilities = async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await fetchFacilities()
      setFacilities(Array.isArray(list) ? list : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load facility locations.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    let retryTimer: number | undefined

    const loadInitial = async (attempt = 0) => {
      try {
        const list = await fetchFacilities()
        if (!active) return
        setError(null)
        setFacilities(Array.isArray(list) ? list : [])
        setLoading(false)
      } catch (err) {
        if (!active) return
        if (attempt < 1) {
          retryTimer = window.setTimeout(() => {
            if (active) void loadInitial(attempt + 1)
          }, 700)
          return
        }
        setError(err instanceof Error ? err.message : 'Unable to load facility locations.')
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
  }, [])

  const filteredFacilities = useMemo(() => {
    const safeFacilities = Array.isArray(facilities) ? facilities : []
    const q = searchQuery.trim().toLowerCase()
    if (!q) return safeFacilities
    return safeFacilities.filter(
      (f) =>
        f.id.toLowerCase().includes(q) ||
        f.name.toLowerCase().includes(q) ||
        f.shortDescription.toLowerCase().includes(q) ||
        (f.address ?? '').toLowerCase().includes(q),
    )
  }, [facilities, searchQuery])

  const summaryStats = useMemo(() => {
    const totalFacilities = facilities.length
    const totalEnclosures = facilities.reduce((sum, f) => sum + (f.totalEnclosures || 0), 0)
    const totalAnimals = facilities.reduce((sum, f) => sum + (f.totalAnimals || 0), 0)
    const totalCapacity = facilities.reduce((sum, f) => sum + (f.totalCapacity || 0), 0)
    const overallOccupancy =
      totalCapacity > 0 ? Math.min(100, Math.round((totalAnimals / totalCapacity) * 100)) : 0

    return {
      totalFacilities,
      totalEnclosures,
      totalAnimals,
      overallOccupancy,
    }
  }, [facilities])

  const handleAddFacility = async (payload: CreateFacilityPayload) => {
    await createFacility(payload)
    await reloadFacilities()
  }

  return (
    <AdminLayout>
      <div className="lg:min-h-[calc(100vh-3rem)] flex flex-col">
        {/* Top Page Header (exact visual alignment with Admin Dashboard) */}
        <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 lg:gap-4 mb-3 sm:mb-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="sm:hidden w-10 h-10 rounded-xl bg-[#EEF9F0] border border-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0 mt-0.5">
              <Home className="w-5 h-5" />
            </div>
            <Home className="hidden sm:block w-7 h-7 text-[#15803D] shrink-0 mt-1" />
            <div className="min-w-0">
              <h1 className="text-[22px] sm:text-[28px] font-extrabold tracking-tight text-[#111827] truncate leading-tight">
                Facilities
              </h1>
              <p className="text-[12.5px] sm:text-[13.5px] font-medium text-[#4B5563] mt-0.5 leading-snug">
                Manage facility locations, enclosures, and related operations.
              </p>
            </div>
          </div>

          {/* Desktop Search + QR Scanner + Notifications + Profile */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search facility, enclosure, or record..."
                aria-label="Search facility"
                className="w-64 xl:w-72 h-10 pl-9 pr-8 rounded-full bg-white border border-[#E5E7EB] text-[13px] font-medium text-[#1F2937] placeholder-[#6B7280] shadow-2xs focus:outline-none focus:border-[#15803D] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#6B7280] hover:text-[#1F2937]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <AdminHeaderActions />
          </div>
        </header>

        {/* Mobile Search + Add Facility Row */}
        <div className="lg:hidden flex flex-col sm:flex-row gap-2.5 mb-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search facility..."
              aria-label="Search facility mobile"
              className="w-full h-10 pl-9 pr-8 rounded-xl bg-white border border-[#E5E7EB] text-[13px] font-medium text-[#1F2937] placeholder-[#6B7280] shadow-2xs focus:outline-none focus:border-[#15803D]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear mobile search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#6B7280] hover:text-[#1F2937]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="sm:hidden inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-[13.5px] font-bold shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Facility</span>
          </button>
        </div>

        {/* 4 Summary Cards Row (NO unnecessary arrow icons) */}
        <section
          aria-label="Facility overview metrics"
          className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 mb-3 sm:mb-4"
        >
          <div className="bg-white rounded-2xl border border-[#ECEFEF] shadow-[0_2px_8px_rgba(15,23,42,0.03)] px-3.5 py-3 sm:px-4 sm:py-3.5 flex items-center gap-3 min-h-[82px] sm:min-h-[88px]">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
              <Home className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11.5px] sm:text-[13px] font-bold text-[#1F2937] leading-tight truncate">
                Total Facilities
              </p>
              <p className="text-[22px] sm:text-[27px] font-extrabold text-[#111827] tabular-nums leading-none mt-1">
                {loading ? '—' : summaryStats.totalFacilities}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#ECEFEF] shadow-[0_2px_8px_rgba(15,23,42,0.03)] px-3.5 py-3 sm:px-4 sm:py-3.5 flex items-center gap-3 min-h-[82px] sm:min-h-[88px]">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11.5px] sm:text-[13px] font-bold text-[#1F2937] leading-tight truncate">
                Total Enclosures
              </p>
              <p className="text-[22px] sm:text-[27px] font-extrabold text-[#111827] tabular-nums leading-none mt-1">
                {loading ? '—' : summaryStats.totalEnclosures}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#ECEFEF] shadow-[0_2px_8px_rgba(15,23,42,0.03)] px-3.5 py-3 sm:px-4 sm:py-3.5 flex items-center gap-3 min-h-[82px] sm:min-h-[88px]">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
              <PawPrint className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11.5px] sm:text-[13px] font-bold text-[#1F2937] leading-tight truncate">
                Total Animals
              </p>
              <p className="text-[22px] sm:text-[27px] font-extrabold text-[#111827] tabular-nums leading-none mt-1">
                {loading ? '—' : summaryStats.totalAnimals}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#ECEFEF] shadow-[0_2px_8px_rgba(15,23,42,0.03)] px-3.5 py-3 sm:px-4 sm:py-3.5 flex items-center gap-3 min-h-[82px] sm:min-h-[88px]">
            <OccupancyRing
              percent={loading ? 0 : summaryStats.overallOccupancy}
              size={42}
              strokeWidth={5}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[11.5px] sm:text-[13px] font-bold text-[#1F2937] leading-tight truncate">
                Overall Occupancy
              </p>
              <p className="text-[22px] sm:text-[26px] font-extrabold text-[#111827] tabular-nums leading-none mt-1">
                {loading ? '—' : `${summaryStats.overallOccupancy}%`}
              </p>
              <div
                aria-hidden="true"
                className="w-full h-1.5 rounded-full bg-[#E5E7EB] overflow-hidden mt-2"
              >
                <div
                  className="h-full rounded-full bg-[#15803D] transition-all duration-300"
                  style={{ width: `${loading ? 0 : summaryStats.overallOccupancy}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Main Facility Locations Container */}
        <section
          aria-label="Facility Locations"
          className="bg-white rounded-2xl border border-[#ECEFEF] shadow-[0_2px_8px_rgba(15,23,42,0.03)] p-4 sm:p-5 flex-1 flex flex-col"
        >
          {/* Section Header */}
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-[17px] sm:text-[19px] font-extrabold text-[#111827] leading-tight">
                  Facility Locations
                </h2>
                <p className="text-[12.5px] sm:text-[13px] font-medium text-[#6B7280] mt-0.5">
                  The {facilities.length} physical {facilities.length === 1 ? 'location' : 'locations'} in the system.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-[13.5px] font-bold shadow-xs transition-colors shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Facility</span>
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-4 flex items-center justify-between gap-3"
            >
              <p className="text-xs sm:text-sm font-medium text-[#DC2626]">{error}</p>
              <button
                type="button"
                onClick={() => void reloadFacilities()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-80 rounded-2xl bg-[#F7F9F7] animate-pulse border border-[#ECEFEF]"
                />
              ))}
            </div>
          ) : filteredFacilities.length === 0 ? (
            <div className="bg-[#F7F9F7] rounded-2xl border border-[#ECEFEF] p-10 text-center text-sm font-medium text-[#6B7280] flex-1 flex items-center justify-center">
              No facilities match &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1 items-stretch">
              {filteredFacilities.map((facility) => (
                <FacilityCard
                  key={facility.id}
                  facility={facility}
                  highlighted={highlightId === facility.id}
                  onSelect={(fac) => navigate(`/admin/facilities/${encodeURIComponent(fac.id)}`)}
                />
              ))}
            </div>
          )}
        </section>

        {addModalOpen && (
          <FacilityFormModal
            mode="create"
            onClose={() => setAddModalOpen(false)}
            onSubmit={handleAddFacility}
          />
        )}
      </div>
    </AdminLayout>
  )
}
