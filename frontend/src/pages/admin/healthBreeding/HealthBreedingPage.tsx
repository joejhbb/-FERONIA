import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Calendar,
  CheckCircle2,
  Dna,
  HeartPulse,
  Search,
  X,
} from 'lucide-react'
import AdminLayout from '../../../components/layout/AdminLayout'
import { AdminHeaderActions } from '../../../components/admin/AdminHeaderControls'
import { useHealthBreeding } from '../../../hooks/useHealthBreeding'
import type {
  EnrichedFollowUpRequest,
  EnrichedObservation,
  EnrichedRescheduleRequest,
  EnrichedVetSchedule,
  VetScheduleType,
} from '../../../types/healthBreeding'
import type { AnimalRecord } from '../../../types/veterinary'
import VetSchedulingTab from './components/VetSchedulingTab'
import BreedingManagementTab from './components/BreedingManagementTab'
import ScheduleCheckupModal from './components/ScheduleCheckupModal'
import ScheduleDetailModal from './components/ScheduleDetailModal'
import {
  AllObservationsModal,
  AllVetRequestsModal,
  FollowUpRequestModal,
  ObservationDetailModal,
  RescheduleRequestModal,
} from './components/ObservationAndRequestModals'

type MainTab = 'scheduling' | 'breeding'

export default function HealthBreedingPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const rawTab = searchParams.get('tab')
  const activeTab: MainTab = rawTab === 'breeding' ? 'breeding' : 'scheduling'

  const {
    snapshot,
    loading,
    error,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    toggleStatusFilter,
    dateSortOrder,
    toggleDateSort,
    filteredSchedules,
    refresh,
  } = useHealthBreeding()

  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [scheduleModalPrefill, setScheduleModalPrefill] = useState<{
    open: boolean
    animalIds?: string[]
    type?: VetScheduleType
    remarks?: string
  }>({ open: false })

  const [selectedSchedule, setSelectedSchedule] = useState<EnrichedVetSchedule | null>(null)
  const [selectedObservation, setSelectedObservation] = useState<EnrichedObservation | null>(null)
  const [allObservationsOpen, setAllObservationsOpen] = useState(false)
  const [selectedFollowUp, setSelectedFollowUp] = useState<EnrichedFollowUpRequest | null>(null)
  const [selectedReschedule, setSelectedReschedule] = useState<EnrichedRescheduleRequest | null>(
    null,
  )
  const [allRequestsOpen, setAllRequestsOpen] = useState(false)

  const headerLookupAnimals: AnimalRecord[] = useMemo(
    () =>
      (snapshot?.selectableAnimals ?? []).map((a) => ({
        id: a.id,
        name: a.name || a.id,
        species: a.species,
        speciesType: 'Wildlife',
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
        archived: false,
      })),
    [snapshot],
  )

  const handleTabSelect = (tab: MainTab) => {
    const next = new URLSearchParams(searchParams)
    if (tab === 'breeding') {
      next.set('tab', 'breeding')
    } else {
      next.delete('tab')
    }
    setSearchParams(next, { replace: true })
  }

  const handleRefreshWithToast = async (message: string) => {
    await refresh()
    setToastMessage(message)
  }

  return (
    <AdminLayout
      animals={headerLookupAnimals}
      onSelectLookup={(target) => {
        if (target.kind === 'animal') {
          navigate(`/admin/animals/${encodeURIComponent(target.id)}`)
        } else if (target.kind === 'facility') {
          navigate(`/admin/facilities/${encodeURIComponent(target.id)}`)
        } else {
          navigate('/admin/facilities')
        }
      }}
    >
      <div className="space-y-4">
        {/* Top Header matching FERONIA Health & Breeding reference */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <HeartPulse className="w-8 h-8 sm:w-9 sm:h-9 text-[#15803D] shrink-0" />
            <div className="min-w-0">
              <h1 className="font-sora text-xl sm:text-2xl font-extrabold tracking-tight text-stone-900 leading-tight">
                {activeTab === 'breeding' ? 'Breeding Management' : 'Health & Breeding'}
              </h1>
              <p className="text-xs sm:text-sm text-stone-500">
                {activeTab === 'breeding'
                  ? 'Manage breeding pairs, readiness assessments, active cycles, and hatchling records.'
                  : 'Coordinate veterinary schedules and manage breeding operations.'}
              </p>
            </div>
          </div>

          {/* Desktop Search + QR Scanner + Notifications + Profile horizontally aligned */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <div className="relative w-64 xl:w-72">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search schedule, animal..."
                className="w-full pl-9 pr-4 py-2 rounded-full bg-white border border-stone-200/90 text-xs sm:text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#15803D] shadow-2xs"
              />
            </div>

            <AdminHeaderActions
              animals={headerLookupAnimals}
              onSelectLookup={(target) => {
                if (target.kind === 'animal') {
                  navigate(`/admin/animals/${encodeURIComponent(target.id)}`)
                } else if (target.kind === 'facility') {
                  navigate(`/admin/facilities/${encodeURIComponent(target.id)}`)
                } else {
                  navigate('/admin/facilities')
                }
              }}
            />
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="lg:hidden relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search schedule, animal..."
            className="w-full pl-9 pr-4 py-2.5 rounded-full bg-white border border-stone-200/90 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#15803D] shadow-2xs"
          />
        </div>

        {/* Two Main Tabs: Veterinary Scheduling & Breeding Management */}
        <div className="flex items-center gap-3">
          <div
            role="tablist"
            aria-label="Health and Breeding modules"
            className="inline-flex rounded-xl bg-white border border-stone-200/90 p-0.5 shadow-2xs overflow-hidden shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'scheduling'}
              onClick={() => handleTabSelect('scheduling')}
              className={`inline-flex items-center gap-2 px-3.5 sm:px-5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                activeTab === 'scheduling'
                  ? 'bg-[#15803D] text-white shadow-xs'
                  : 'text-stone-700 hover:bg-stone-50'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Veterinary Scheduling</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'breeding'}
              onClick={() => handleTabSelect('breeding')}
              className={`inline-flex items-center gap-2 px-3.5 sm:px-5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                activeTab === 'breeding'
                  ? 'bg-[#15803D] text-white shadow-xs'
                  : 'text-stone-700 hover:bg-stone-50'
              }`}
            >
              <Dna className="w-4 h-4" />
              <span>Breeding Management</span>
            </button>
          </div>

          <div className="hidden sm:block flex-1 h-px bg-[#7BC48D]/70" />
        </div>

        {/* Feedback Toast */}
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

        {/* Loading / Error / Tab Views */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-stone-200/80 p-8 text-center text-xs font-medium text-stone-500">
            Loading Health &amp; Breeding records...
          </div>
        ) : error || !snapshot ? (
          <div className="bg-rose-50 rounded-2xl border border-rose-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs font-medium text-rose-700">
              {error ?? 'Unable to load Health & Breeding data.'}
            </p>
            <button
              type="button"
              onClick={() => void refresh()}
              className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100/50 self-start"
            >
              Retry
            </button>
          </div>
        ) : activeTab === 'scheduling' ? (
          <VetSchedulingTab
            summary={snapshot.summary}
            schedules={filteredSchedules}
            urgentRequests={snapshot.urgentRequests}
            observations={snapshot.observations}
            followUpRequests={snapshot.followUpRequests}
            rescheduleRequests={snapshot.rescheduleRequests}
            statusFilter={statusFilter}
            dateSortOrder={dateSortOrder}
            onToggleStatusFilter={toggleStatusFilter}
            onClearStatusFilter={() => setStatusFilter('All')}
            onToggleDateSort={toggleDateSort}
            onOpenScheduleModal={(prefill) =>
              setScheduleModalPrefill({
                open: true,
                animalIds: prefill?.animalIds,
                type: prefill?.type,
                remarks: prefill?.remarks,
              })
            }
            onSelectSchedule={(sch) => setSelectedSchedule(sch)}
            onSelectObservation={(obs) => setSelectedObservation(obs)}
            onViewAllObservations={() => setAllObservationsOpen(true)}
            onSelectFollowUpRequest={(req) => setSelectedFollowUp(req)}
            onSelectRescheduleRequest={(req) => setSelectedReschedule(req)}
            onViewAllRequests={() => setAllRequestsOpen(true)}
          />
        ) : (
          <BreedingManagementTab
            pairs={snapshot.breedingPairs}
            cycles={snapshot.breedingCycles}
            forecast={snapshot.breedingForecast}
            selectableAnimals={snapshot.selectableAnimals}
            speciesOptions={snapshot.speciesOptions}
            enclosures={snapshot.enclosures}
            search={search}
            onRefresh={handleRefreshWithToast}
          />
        )}
      </div>

      {/* Modals */}
      {scheduleModalPrefill.open && snapshot && (
        <ScheduleCheckupModal
          selectableAnimals={snapshot.selectableAnimals}
          speciesOptions={snapshot.speciesOptions}
          facilities={snapshot.facilities}
          enclosures={snapshot.enclosures}
          prefill={{
            animalIds: scheduleModalPrefill.animalIds,
            type: scheduleModalPrefill.type,
            remarks: scheduleModalPrefill.remarks,
          }}
          onClose={() => setScheduleModalPrefill({ open: false })}
          onCreated={async ({ schedule, urgentRequest }) => {
            const msg = urgentRequest
              ? `Urgent checkup ${schedule.id} (${urgentRequest.id}) submitted for ${schedule.animals.length} animal${schedule.animals.length === 1 ? '' : 's'} with individual medical records.`
              : `Routine checkup ${schedule.id} scheduled for ${schedule.animals.length} animal${schedule.animals.length === 1 ? '' : 's'} (${schedule.examinationIds.join(', ')}).`
            await handleRefreshWithToast(msg)
          }}
        />
      )}

      {selectedSchedule && snapshot && (
        <ScheduleDetailModal
          schedule={selectedSchedule}
          urgentRequest={
            selectedSchedule.urgentRequestId
              ? snapshot.urgentRequests.find((u) => u.id === selectedSchedule.urgentRequestId) ??
                null
              : null
          }
          onClose={() => setSelectedSchedule(null)}
          onUpdated={handleRefreshWithToast}
        />
      )}

      {selectedObservation && (
        <ObservationDetailModal
          observation={selectedObservation}
          onClose={() => setSelectedObservation(null)}
          onScheduleFromObservation={(prefill) =>
            setScheduleModalPrefill({
              open: true,
              animalIds: prefill.animalIds,
              type: prefill.type,
              remarks: prefill.remarks,
            })
          }
        />
      )}

      {allObservationsOpen && snapshot && (
        <AllObservationsModal
          observations={snapshot.observations}
          onClose={() => setAllObservationsOpen(false)}
          onSelectObservation={(obs) => setSelectedObservation(obs)}
        />
      )}

      {selectedFollowUp && (
        <FollowUpRequestModal
          request={selectedFollowUp}
          onClose={() => setSelectedFollowUp(null)}
          onCompleted={handleRefreshWithToast}
        />
      )}

      {selectedReschedule && (
        <RescheduleRequestModal
          request={selectedReschedule}
          onClose={() => setSelectedReschedule(null)}
          onCompleted={handleRefreshWithToast}
        />
      )}

      {allRequestsOpen && snapshot && (
        <AllVetRequestsModal
          followUpRequests={snapshot.followUpRequests}
          rescheduleRequests={snapshot.rescheduleRequests}
          onClose={() => setAllRequestsOpen(false)}
          onSelectFollowUp={(req) => setSelectedFollowUp(req)}
          onSelectReschedule={(req) => setSelectedReschedule(req)}
        />
      )}
    </AdminLayout>
  )
}
