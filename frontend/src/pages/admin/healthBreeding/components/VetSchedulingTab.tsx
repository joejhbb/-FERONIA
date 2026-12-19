import {
  AlertTriangle,
  Calendar,
  ChevronRight,
  ClipboardList,
  Clock,
  Eye,
  Plus,
} from 'lucide-react'
import type {
  EnrichedFollowUpRequest,
  EnrichedObservation,
  EnrichedRescheduleRequest,
  EnrichedVetSchedule,
  UrgentVetRequestRecord,
  VetScheduleStatus,
} from '../../../../types/healthBreeding'

interface VetSchedulingTabProps {
  summary: { upcoming: number; due: number; overdue: number }
  schedules: EnrichedVetSchedule[]
  urgentRequests: UrgentVetRequestRecord[]
  observations: EnrichedObservation[]
  followUpRequests: EnrichedFollowUpRequest[]
  rescheduleRequests: EnrichedRescheduleRequest[]
  statusFilter: 'All' | 'Upcoming' | 'Due' | 'Overdue'
  dateSortOrder: 'asc' | 'desc'
  onToggleStatusFilter: (status: Extract<VetScheduleStatus, 'Upcoming' | 'Due' | 'Overdue'>) => void
  onClearStatusFilter: () => void
  onToggleDateSort: () => void
  onOpenScheduleModal: (prefill?: { animalIds?: string[]; type?: 'Routine' | 'Urgent'; remarks?: string }) => void
  onSelectSchedule: (schedule: EnrichedVetSchedule) => void
  onSelectObservation: (obs: EnrichedObservation) => void
  onViewAllObservations: () => void
  onSelectFollowUpRequest: (req: EnrichedFollowUpRequest) => void
  onSelectRescheduleRequest: (req: EnrichedRescheduleRequest) => void
  onViewAllRequests: () => void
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

function ScheduleTypeBadge({ type }: { type: EnrichedVetSchedule['scheduleType'] }) {
  if (type === 'Urgent') {
    return (
      <span className="inline-flex items-center justify-center px-3 py-0.5 rounded-full bg-[#FDE8E8] text-[#B91C1C] text-xs font-bold">
        Urgent
      </span>
    )
  }
  return (
    <span className="inline-flex items-center justify-center px-3 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-xs font-bold">
      Routine
    </span>
  )
}

function ScheduleStatusBadge({ status }: { status: VetScheduleStatus }) {
  if (status === 'Overdue') {
    return (
      <span className="inline-flex items-center justify-center px-3 py-0.5 rounded-full bg-[#FDE8E8] text-[#B91C1C] text-xs font-bold">
        Overdue
      </span>
    )
  }
  if (status === 'Due') {
    return (
      <span className="inline-flex items-center justify-center px-3.5 py-0.5 rounded-full bg-[#FBF0D9] text-[#A16207] text-xs font-bold">
        Due
      </span>
    )
  }
  if (status === 'Completed') {
    return (
      <span className="inline-flex items-center justify-center px-3 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
        Completed
      </span>
    )
  }
  if (status === 'Cancelled') {
    return (
      <span className="inline-flex items-center justify-center px-3 py-0.5 rounded-full bg-stone-100 text-stone-500 text-xs font-bold">
        Cancelled
      </span>
    )
  }
  return (
    <span className="inline-flex items-center justify-center px-3 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-xs font-bold">
      Upcoming
    </span>
  )
}

function ObservationPriorityBadge({ priority }: { priority: 'High' | 'Medium' | 'Low' }) {
  if (priority === 'High') {
    return (
      <span className="inline-flex items-center justify-center min-w-[66px] px-2.5 py-0.5 rounded-full bg-[#FDE8E8] text-[#B91C1C] text-xs font-bold">
        High
      </span>
    )
  }
  if (priority === 'Medium') {
    return (
      <span className="inline-flex items-center justify-center min-w-[66px] px-2.5 py-0.5 rounded-full bg-[#FBF0D9] text-[#A16207] text-xs font-bold">
        Medium
      </span>
    )
  }
  return (
    <span className="inline-flex items-center justify-center min-w-[66px] px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-xs font-bold">
      Low
    </span>
  )
}

export default function VetSchedulingTab({
  summary,
  schedules,
  urgentRequests,
  observations,
  followUpRequests,
  rescheduleRequests,
  statusFilter,
  dateSortOrder,
  onToggleStatusFilter,
  onClearStatusFilter,
  onToggleDateSort,
  onOpenScheduleModal,
  onSelectSchedule,
  onSelectObservation,
  onViewAllObservations,
  onSelectFollowUpRequest,
  onSelectRescheduleRequest,
  onViewAllRequests,
}: VetSchedulingTabProps) {
  const pendingFollowUpRequests = followUpRequests.filter(
    (r) => r.status === 'Pending Admin Approval',
  )
  const pendingRescheduleRequests = rescheduleRequests.filter(
    (r) => r.status === 'Pending Admin Approval',
  )
  const combinedRequestsCount =
    pendingFollowUpRequests.length + pendingRescheduleRequests.length

  const displayFollowUps =
    pendingFollowUpRequests.length > 0 ? pendingFollowUpRequests : followUpRequests
  const displayReschedules =
    pendingRescheduleRequests.length > 0 ? pendingRescheduleRequests : rescheduleRequests

  const topObservations = observations.slice(0, 3)

  return (
    <div className="space-y-4">
      {/* 1. Three Summary KPI Cards: Upcoming | Due | Overdue */}
      <section aria-label="Veterinary schedule status summary" className="grid grid-cols-3 gap-2.5 sm:gap-4">
        {/* Upcoming */}
        <button
          type="button"
          onClick={() => onToggleStatusFilter('Upcoming')}
          className={`group text-left rounded-2xl border bg-[#F0FDF4] border-[#DFEFE1] hover:border-[#BBF7D0] px-3 py-3 sm:px-5 sm:py-4 flex items-center justify-between gap-2 transition-all ${
            statusFilter === 'Upcoming' ? 'ring-2 ring-[#15803D]/25 shadow-xs' : 'shadow-2xs'
          }`}
        >
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <Calendar className="w-6 h-6 sm:w-7 sm:h-7 text-[#15803D] shrink-0" />
            <div className="min-w-0">
              <span className="block text-[11px] sm:text-xs font-bold text-stone-800 truncate">
                Upcoming
              </span>
              <span className="font-sora text-xl sm:text-[28px] font-extrabold text-stone-900 tabular-nums leading-tight block">
                {summary.upcoming}
              </span>
            </div>
          </div>
          <ChevronRight className="hidden sm:block w-4 h-4 text-stone-500 group-hover:translate-x-0.5 transition-transform shrink-0" />
        </button>

        {/* Due */}
        <button
          type="button"
          onClick={() => onToggleStatusFilter('Due')}
          className={`group text-left rounded-2xl border bg-[#FDF7DF] border-[#F3E6B8] hover:border-[#E5C97B] px-3 py-3 sm:px-5 sm:py-4 flex items-center justify-between gap-2 transition-all ${
            statusFilter === 'Due' ? 'ring-2 ring-[#D9820B]/30 shadow-xs' : 'shadow-2xs'
          }`}
        >
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <Clock className="w-6 h-6 sm:w-7 sm:h-7 text-[#EAB308] shrink-0" />
            <div className="min-w-0">
              <span className="block text-[11px] sm:text-xs font-bold text-stone-800 truncate">
                Due
              </span>
              <span className="font-sora text-xl sm:text-[28px] font-extrabold text-stone-900 tabular-nums leading-tight block">
                {summary.due}
              </span>
            </div>
          </div>
          <ChevronRight className="hidden sm:block w-4 h-4 text-stone-500 group-hover:translate-x-0.5 transition-transform shrink-0" />
        </button>

        {/* Overdue */}
        <button
          type="button"
          onClick={() => onToggleStatusFilter('Overdue')}
          className={`group text-left rounded-2xl border bg-[#FDEEEF] border-[#F8D0D3] hover:border-[#F0A5AC] px-3 py-3 sm:px-5 sm:py-4 flex items-center justify-between gap-2 transition-all ${
            statusFilter === 'Overdue' ? 'ring-2 ring-[#EF4444]/30 shadow-xs' : 'shadow-2xs'
          }`}
        >
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <AlertTriangle className="w-6 h-6 sm:w-7 sm:h-7 text-[#EF4444] shrink-0" />
            <div className="min-w-0">
              <span className="block text-[11px] sm:text-xs font-bold text-stone-800 truncate">
                Overdue
              </span>
              <span className="font-sora text-xl sm:text-[28px] font-extrabold text-stone-900 tabular-nums leading-tight block">
                {summary.overdue}
              </span>
            </div>
          </div>
          <ChevronRight className="hidden sm:block w-4 h-4 text-stone-500 group-hover:translate-x-0.5 transition-transform shrink-0" />
        </button>
      </section>

      {/* 2. Veterinary Schedules Table Card */}
      <section className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="px-4 py-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Calendar className="w-5 h-5 text-[#15803D] shrink-0" />
            <h2 className="font-sora text-base sm:text-lg font-extrabold text-stone-900">
              Veterinary Schedules
            </h2>

            {statusFilter !== 'All' && (
              <button
                type="button"
                onClick={onClearStatusFilter}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-xs font-semibold hover:bg-emerald-100"
              >
                <span>Filtered: {statusFilter}</span>
                <span aria-hidden="true">×</span>
              </button>
            )}

            {urgentRequests.some((u) => u.triageStatus !== 'Resolved') && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FDE8E8] text-[#B91C1C] text-[11px] font-bold">
                {urgentRequests.filter((u) => u.triageStatus !== 'Resolved').length} Urgent Request
                {urgentRequests.filter((u) => u.triageStatus !== 'Resolved').length === 1
                  ? ''
                  : 's'}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenScheduleModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Schedule Checkup</span>
          </button>
        </div>

        {schedules.length === 0 ? (
          <div className="px-6 py-10 text-center border-t border-stone-100">
            <p className="font-sora text-sm font-bold text-stone-800">
              No veterinary schedules match your filter
            </p>
            <p className="text-xs text-stone-500 mt-1">
              Clear the status filter or click Schedule Checkup to create a new appointment.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-[#DCFCE7] border-y border-[#BBF7D0] text-xs font-bold text-stone-900">
                    <th className="py-2.5 pl-5 pr-3">Schedule ID</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Animal(s)</th>
                    <th className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={onToggleDateSort}
                        className="inline-flex items-center gap-1 hover:text-[#15803D] transition-colors"
                        aria-label={`Sort by Schedule Date (${dateSortOrder === 'asc' ? 'earliest first' : 'latest first'})`}
                      >
                        <span>Schedule Date</span>
                        <span className="text-[10px] leading-none">
                          {dateSortOrder === 'asc' ? '▲' : '▼'}
                        </span>
                      </button>
                    </th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 pr-4 pl-2 w-8">
                      <span className="sr-only">Details</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs sm:text-sm">
                  {schedules.map((sch) => (
                    <tr
                      key={sch.id}
                      onClick={() => onSelectSchedule(sch)}
                      className="group cursor-pointer hover:bg-stone-50/75 transition-colors"
                    >
                      <td className="py-3 pl-5 pr-3 font-semibold text-stone-800 tabular-nums whitespace-nowrap">
                        {sch.id}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <ScheduleTypeBadge type={sch.scheduleType} />
                      </td>
                      <td className="py-3 px-3 font-medium text-stone-800">
                        <div className="flex flex-wrap items-center gap-1">
                          <span>{sch.animalSummaryLabel}</span>
                          {sch.animals.length > 1 && (
                            <span className="text-[11px] text-stone-400 font-normal">
                              ({sch.animals.length} exams)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-stone-700 whitespace-nowrap tabular-nums">
                        <span className="inline-flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-stone-600 shrink-0" />
                          <span>
                            {formatDisplayDate(sch.scheduledDate)} · {sch.scheduledTime}
                          </span>
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <ScheduleStatusBadge status={sch.status} />
                      </td>
                      <td className="py-3 pr-4 pl-2 text-right">
                        <ChevronRight className="w-4 h-4 text-stone-500 group-hover:text-[#15803D] group-hover:translate-x-0.5 transition-all inline-block" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Compact Card List */}
            <div className="md:hidden divide-y divide-stone-100 border-t border-stone-100">
              {schedules.map((sch) => (
                <button
                  key={sch.id}
                  type="button"
                  onClick={() => onSelectSchedule(sch)}
                  className="w-full text-left px-4 py-3 flex items-center justify-between gap-2.5 hover:bg-stone-50/75"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-sora text-xs font-extrabold text-stone-900 tabular-nums">
                        {sch.id}
                      </span>
                      <ScheduleTypeBadge type={sch.scheduleType} />
                      <ScheduleStatusBadge status={sch.status} />
                    </div>
                    <p className="text-xs font-semibold text-stone-800 truncate">
                      {sch.animalSummaryLabel}
                    </p>
                    <p className="text-[11px] text-stone-500 inline-flex items-center gap-1.5 tabular-nums">
                      <Calendar className="w-3 h-3" />
                      <span>
                        {formatDisplayDate(sch.scheduledDate)} · {sch.scheduledTime}
                      </span>
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-stone-400 shrink-0" />
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      {/* 3. Bottom Two Cards: Recent Health Observations (from Keeper) & Requests from Veterinarian */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Recent Health Observations (from Keeper) */}
        <section className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden flex flex-col">
          <div className="px-4 py-3.5 sm:px-5 border-b border-stone-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Eye className="w-4 h-4 sm:w-5 sm:h-5 text-[#15803D] shrink-0" />
              <h2 className="font-sora text-sm sm:text-base font-extrabold text-stone-900 truncate">
                Recent Health Observations{' '}
                <span className="text-xs font-semibold text-stone-500">(from Keeper)</span>
              </h2>
            </div>

            <button
              type="button"
              onClick={onViewAllObservations}
              className="px-3 py-1 rounded-full bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] text-xs font-bold shrink-0 transition-colors"
            >
              View All
            </button>
          </div>

          <div className="divide-y divide-stone-100 flex-1">
            {topObservations.map((obs) => (
              <button
                key={obs.id}
                type="button"
                onClick={() => onSelectObservation(obs)}
                className="w-full text-left px-4 py-3 sm:px-5 flex items-center justify-between gap-3 hover:bg-stone-50/75 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={obs.image}
                    alt={obs.species}
                    className="w-12 h-9 rounded-lg object-cover border border-stone-200/80 bg-stone-100 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-sora text-xs sm:text-sm font-extrabold text-stone-900 leading-tight">
                      {obs.animalId}
                    </p>
                    <p className="text-xs text-stone-600 truncate mt-0.5">{obs.concern}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <ObservationPriorityBadge priority={obs.displayPriority} />
                  <ChevronRight className="w-4 h-4 text-stone-500" />
                </div>
              </button>
            ))}

            {topObservations.length === 0 && (
              <p className="px-5 py-8 text-center text-xs text-stone-500">
                No keeper health observations logged yet.
              </p>
            )}
          </div>
        </section>

        {/* Right: Requests from Veterinarian */}
        <section className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden flex flex-col">
          <div className="px-4 py-3.5 sm:px-5 border-b border-stone-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <ClipboardList className="w-4 h-4 sm:w-5 sm:h-5 text-[#15803D] shrink-0" />
              <h2 className="font-sora text-sm sm:text-base font-extrabold text-stone-900 truncate">
                Requests from Veterinarian
              </h2>
              {combinedRequestsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-bold">
                  {combinedRequestsCount}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onViewAllRequests}
              className="px-3 py-1 rounded-full bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] text-xs font-bold shrink-0 transition-colors"
            >
              View All
            </button>
          </div>

          <div className="divide-y divide-stone-100 flex-1">
            {displayFollowUps.slice(0, 1).map((req) => (
              <button
                key={req.id}
                type="button"
                onClick={() => onSelectFollowUpRequest(req)}
                className="w-full text-left px-4 py-3.5 sm:px-5 flex items-center justify-between gap-3 hover:bg-stone-50/75 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Calendar className="w-4 h-4 text-stone-600 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-sora text-xs sm:text-sm font-extrabold text-stone-900 leading-tight">
                      Follow-up Examination
                    </p>
                    <p className="text-xs text-stone-700 truncate mt-0.5">
                      {req.animalId} · {req.reason}
                    </p>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      Requested: {formatDisplayDate(req.requestedAt.slice(0, 10))}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`inline-flex items-center justify-center min-w-[82px] px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      req.status === 'Scheduled'
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-[#E0ECFF] text-[#1D4ED8]'
                    }`}
                  >
                    {req.status === 'Scheduled' ? 'Scheduled' : 'Follow-up'}
                  </span>
                  <ChevronRight className="w-4 h-4 text-stone-500" />
                </div>
              </button>
            ))}

            {displayReschedules.slice(0, 1).map((req) => (
              <button
                key={req.id}
                type="button"
                onClick={() => onSelectRescheduleRequest(req)}
                className="w-full text-left px-4 py-3.5 sm:px-5 flex items-center justify-between gap-3 hover:bg-stone-50/75 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Calendar className="w-4 h-4 text-stone-600 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-sora text-xs sm:text-sm font-extrabold text-stone-900 leading-tight">
                      Reschedule Request
                    </p>
                    <p className="text-xs text-stone-700 truncate mt-0.5">
                      {req.animalId} · Adjust to {formatDisplayDate(req.requestedDate)}
                    </p>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      Requested: {formatDisplayDate(req.requestedAt.slice(0, 10))}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`inline-flex items-center justify-center min-w-[82px] px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      req.status === 'Approved'
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-[#F3E8FF] text-[#7E22CE]'
                    }`}
                  >
                    {req.status === 'Approved' ? 'Approved' : 'Reschedule'}
                  </span>
                  <ChevronRight className="w-4 h-4 text-stone-500" />
                </div>
              </button>
            ))}

            {displayFollowUps.length === 0 && displayReschedules.length === 0 && (
              <p className="px-5 py-8 text-center text-xs text-stone-500">
                No pending requests from Veterinarian.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
