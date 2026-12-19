import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Eye,
  Plus,
  X,
} from 'lucide-react'
import type {
  EnrichedFollowUpRequest,
  EnrichedObservation,
  EnrichedRescheduleRequest,
} from '../../../../types/healthBreeding'
import {
  approveVetReschedule,
  scheduleVetFollowUp,
} from '../../../../services/healthBreedingService'

function getDefaultFutureISO(offsetDays: number): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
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

function PriorityPill({ priority }: { priority: 'High' | 'Medium' | 'Low' }) {
  if (priority === 'High') {
    return (
      <span className="px-2.5 py-0.5 rounded-full bg-[#FDE8E8] text-[#B91C1C] text-xs font-bold">
        High
      </span>
    )
  }
  if (priority === 'Medium') {
    return (
      <span className="px-2.5 py-0.5 rounded-full bg-[#FBF0D9] text-[#A16207] text-xs font-bold">
        Medium
      </span>
    )
  }
  return (
    <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-xs font-bold">
      Low
    </span>
  )
}

/* 1. Observation Detail Modal */
export function ObservationDetailModal({
  observation,
  onClose,
  onScheduleFromObservation,
}: {
  observation: EnrichedObservation
  onClose: () => void
  onScheduleFromObservation: (prefill: {
    animalIds: string[]
    type: 'Routine' | 'Urgent'
    remarks: string
  }) => void
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-lg bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <Eye className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-sora text-base font-extrabold text-stone-900">
                Keeper Health Observation
              </h2>
              <p className="text-xs text-stone-500">{observation.id}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close observation modal"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-stone-50 border border-stone-200/70">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={observation.image}
                alt={observation.species}
                className="w-14 h-11 rounded-lg object-cover border border-stone-200 shrink-0"
              />
              <div className="min-w-0">
                <p className="font-sora text-sm font-extrabold text-stone-900">
                  {observation.animalId} · {observation.animalName}
                </p>
                <p className="text-xs text-stone-500">{observation.species}</p>
              </div>
            </div>
            <PriorityPill priority={observation.displayPriority} />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Reported Concern
            </p>
            <p className="text-sm text-stone-800 bg-stone-50/70 border border-stone-200/60 rounded-xl p-3">
              {observation.concern}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 pt-1">
              <span>Reported by: {observation.reportedByKeeper}</span>
              <span>{observation.reportedAt}</span>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-stone-100 bg-stone-50/70 flex flex-wrap items-center justify-between gap-2">
          <Link
            to={`/admin/animals/${encodeURIComponent(observation.animalId)}`}
            onClick={onClose}
            className="inline-flex items-center gap-1 text-xs font-semibold text-stone-700 hover:text-[#15803D]"
          >
            <span>View Animal Profile</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose()
                onScheduleFromObservation({
                  animalIds: [observation.animalId],
                  type: 'Urgent',
                  remarks: `Keeper report (${observation.id}): ${observation.concern}`,
                })
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FDE8E8] hover:bg-rose-200/70 text-[#B91C1C] text-xs font-bold"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Urgent Checkup</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose()
                onScheduleFromObservation({
                  animalIds: [observation.animalId],
                  type: 'Routine',
                  remarks: `Keeper observation follow-up (${observation.id}): ${observation.concern}`,
                })
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Schedule Checkup</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* 2. View All Observations Modal */
export function AllObservationsModal({
  observations,
  onClose,
  onSelectObservation,
}: {
  observations: EnrichedObservation[]
  onClose: () => void
  onSelectObservation: (obs: EnrichedObservation) => void
}) {
  const [filter, setFilter] = useState<'All' | 'High' | 'Medium' | 'Low'>('All')
  const visible =
    filter === 'All' ? observations : observations.filter((o) => o.displayPriority === filter)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-2xl max-h-[88vh] bg-white rounded-2xl border border-stone-200 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Eye className="w-5 h-5 text-[#15803D]" />
            <div>
              <h2 className="font-sora text-base font-extrabold text-stone-900">
                All Health Observations (from Keeper)
              </h2>
              <p className="text-xs text-stone-500">
                {observations.length} keeper reports logged across facilities
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close observations list"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-2.5 border-b border-stone-100 bg-stone-50/70 flex flex-wrap items-center gap-1.5">
          {(['All', 'High', 'Medium', 'Low'] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setFilter(level)}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                filter === level
                  ? 'bg-[#15803D] text-white'
                  : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-100'
              }`}
            >
              {level}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-stone-100">
          {visible.map((obs) => (
            <button
              key={obs.id}
              type="button"
              onClick={() => {
                onClose()
                onSelectObservation(obs)
              }}
              className="w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-stone-50/80"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={obs.image}
                  alt={obs.species}
                  className="w-12 h-9 rounded-lg object-cover border border-stone-200 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-sora text-xs font-extrabold text-stone-900">
                      {obs.animalId} · {obs.animalName}
                    </span>
                    <span className="text-[11px] text-stone-400">{obs.reportedByKeeper}</span>
                  </div>
                  <p className="text-xs text-stone-700 truncate mt-0.5">{obs.concern}</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">{obs.reportedAt}</p>
                </div>
              </div>
              <PriorityPill priority={obs.displayPriority} />
            </button>
          ))}
          {visible.length === 0 && (
            <p className="px-5 py-10 text-center text-xs text-stone-500">
              No keeper observations match this priority filter.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

/* 3. Follow-up Examination Request Modal */
export function FollowUpRequestModal({
  request,
  onClose,
  onCompleted,
}: {
  request: EnrichedFollowUpRequest
  onClose: () => void
  onCompleted: (msg: string) => Promise<void>
}) {
  const [dueDate, setDueDate] = useState(() => request.confirmedDate || getDefaultFutureISO(2))
  const [dueTime, setDueTime] = useState(() => request.confirmedTime || '9:00 AM')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!dueDate) {
      setError('Select a due date for the follow-up examination.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await scheduleVetFollowUp(request.id, dueDate, dueTime)
      await onCompleted(
        `Follow-up examination for ${request.animalId} scheduled for ${formatDisplayDate(dueDate)} · ${dueTime}.`,
      )
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to schedule follow-up.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-lg bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#E0ECFF] text-[#1D4ED8] flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-sora text-base font-extrabold text-stone-900">
                Follow-up Examination Request
              </h2>
              <p className="text-xs text-stone-500">
                {request.id} · Requested by {request.requestedBy}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close follow-up modal"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-stone-50 border border-stone-200/70">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={request.image}
                alt={request.species}
                className="w-12 h-9 rounded-lg object-cover border border-stone-200 shrink-0"
              />
              <div className="min-w-0">
                <p className="font-sora text-sm font-extrabold text-stone-900">
                  {request.animalId} · {request.animalName}
                </p>
                <p className="text-xs text-stone-500">
                  {request.species} · Recommended: {request.recommendedTimeframe}
                </p>
              </div>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-bold shrink-0 ${
                request.status === 'Scheduled'
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : 'bg-[#E0ECFF] text-[#1D4ED8]'
              }`}
            >
              {request.status === 'Scheduled' ? 'Scheduled' : 'Follow-up'}
            </span>
          </div>

          <div className="text-xs space-y-1">
            <p className="font-bold text-stone-800">{request.reason}</p>
            {request.notes && <p className="text-stone-600">{request.notes}</p>}
            <p className="text-stone-400">
              Requested: {formatDisplayDate(request.requestedAt.slice(0, 10))}
            </p>
          </div>

          {request.status === 'Pending Admin Approval' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Confirmed Date
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Confirmed Time
                </label>
                <select
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] p-3 text-xs font-semibold text-[#15803D] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Scheduled for{' '}
                {request.confirmedDate
                  ? `${formatDisplayDate(request.confirmedDate)}${request.confirmedTime ? ` · ${request.confirmedTime}` : ''}`
                  : 'confirmed date'}
                .
              </span>
            </div>
          )}

          {error && (
            <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Close
            </button>
            {request.status === 'Pending Admin Approval' && (
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold"
              >
                {submitting ? 'Scheduling...' : 'Confirm & Schedule Follow-up'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}

/* 4. Reschedule Request Modal */
export function RescheduleRequestModal({
  request,
  onClose,
  onCompleted,
}: {
  request: EnrichedRescheduleRequest
  onClose: () => void
  onCompleted: (msg: string) => Promise<void>
}) {
  const [confirmedDate, setConfirmedDate] = useState(request.requestedDate)
  const [confirmedTime, setConfirmedTime] = useState(request.requestedTime || '10:00 AM')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!confirmedDate) {
      setError('Select a confirmed date.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await approveVetReschedule(request.id, confirmedDate, confirmedTime)
      await onCompleted(
        `Approved reschedule ${request.id} for ${request.animalId} to ${formatDisplayDate(confirmedDate)} · ${confirmedTime}.`,
      )
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to approve reschedule.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-lg bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F3E8FF] text-[#7E22CE] flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-sora text-base font-extrabold text-stone-900">
                Reschedule Request Review
              </h2>
              <p className="text-xs text-stone-500">
                {request.id} · {request.targetId} · {request.requestedBy}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reschedule modal"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleApprove} className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-stone-50 border border-stone-200/70">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={request.image}
                alt={request.species}
                className="w-12 h-9 rounded-lg object-cover border border-stone-200 shrink-0"
              />
              <div className="min-w-0">
                <p className="font-sora text-sm font-extrabold text-stone-900">
                  {request.animalId} · {request.animalName}
                </p>
                <p className="text-xs text-stone-500">{request.species}</p>
              </div>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-bold shrink-0 ${
                request.status === 'Approved'
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : 'bg-[#F3E8FF] text-[#7E22CE]'
              }`}
            >
              {request.status === 'Approved' ? 'Approved' : 'Reschedule'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/70">
              <span className="text-stone-400 font-semibold block">Current Schedule</span>
              <span className="font-bold text-stone-800 mt-0.5 block">
                {formatDisplayDate(request.currentDate)}
              </span>
              <span className="text-stone-500">{request.currentTime}</span>
            </div>
            <div className="p-3 rounded-xl bg-purple-50/60 border border-purple-200/80">
              <span className="text-[#7E22CE] font-semibold block">Vet Requested</span>
              <span className="font-bold text-stone-900 mt-0.5 block">
                {formatDisplayDate(request.requestedDate)}
              </span>
              <span className="text-stone-600">{request.requestedTime}</span>
            </div>
          </div>

          <div className="text-xs space-y-1">
            <p className="font-bold text-stone-700">Reason</p>
            <p className="text-stone-600 bg-stone-50/80 border border-stone-200/60 rounded-xl p-2.5">
              {request.reason}
            </p>
          </div>

          {request.status === 'Pending Admin Approval' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Confirmed Date
                </label>
                <input
                  type="date"
                  value={confirmedDate}
                  onChange={(e) => setConfirmedDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Confirmed Time
                </label>
                <select
                  value={TIME_SLOTS.includes(confirmedTime) ? confirmedTime : '10:00 AM'}
                  onChange={(e) => setConfirmedTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] p-3 text-xs font-semibold text-[#15803D] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Reschedule approved and synced with Veterinary Schedules.</span>
            </div>
          )}

          {error && (
            <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Close
            </button>
            {request.status === 'Pending Admin Approval' && (
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold"
              >
                {submitting ? 'Approving...' : 'Approve Reschedule'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}

/* 5. View All Vet Requests Modal */
export function AllVetRequestsModal({
  followUpRequests,
  rescheduleRequests,
  onClose,
  onSelectFollowUp,
  onSelectReschedule,
}: {
  followUpRequests: EnrichedFollowUpRequest[]
  rescheduleRequests: EnrichedRescheduleRequest[]
  onClose: () => void
  onSelectFollowUp: (req: EnrichedFollowUpRequest) => void
  onSelectReschedule: (req: EnrichedRescheduleRequest) => void
}) {
  const [filter, setFilter] = useState<'All' | 'Pending' | 'Resolved'>('All')

  const showFollowUps = followUpRequests.filter((r) => {
    if (filter === 'Pending') return r.status === 'Pending Admin Approval'
    if (filter === 'Resolved') return r.status !== 'Pending Admin Approval'
    return true
  })
  const showReschedules = rescheduleRequests.filter((r) => {
    if (filter === 'Pending') return r.status === 'Pending Admin Approval'
    if (filter === 'Resolved') return r.status !== 'Pending Admin Approval'
    return true
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-2xl max-h-[88vh] bg-white rounded-2xl border border-stone-200 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ClipboardList className="w-5 h-5 text-[#15803D]" />
            <div>
              <h2 className="font-sora text-base font-extrabold text-stone-900">
                All Requests from Veterinarian
              </h2>
              <p className="text-xs text-stone-500">
                Follow-up examination and reschedule requests awaiting or cleared by Admin
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close vet requests modal"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-2.5 border-b border-stone-100 bg-stone-50/70 flex flex-wrap items-center gap-1.5">
          {(['All', 'Pending', 'Resolved'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                filter === tab
                  ? 'bg-[#15803D] text-white'
                  : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-stone-100">
          {showFollowUps.map((req) => (
            <button
              key={req.id}
              type="button"
              onClick={() => {
                onClose()
                onSelectFollowUp(req)
              }}
              className="w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-stone-50/80"
            >
              <div className="min-w-0">
                <p className="font-sora text-xs sm:text-sm font-extrabold text-stone-900">
                  Follow-up Examination · {req.id}
                </p>
                <p className="text-xs text-stone-700 truncate mt-0.5">
                  {req.animalId} ({req.animalName}) · {req.reason}
                </p>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  Requested: {formatDisplayDate(req.requestedAt.slice(0, 10))} · {req.requestedBy}
                </p>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold shrink-0 ${
                  req.status === 'Scheduled'
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : 'bg-[#E0ECFF] text-[#1D4ED8]'
                }`}
              >
                {req.status === 'Scheduled' ? 'Scheduled' : 'Follow-up'}
              </span>
            </button>
          ))}

          {showReschedules.map((req) => (
            <button
              key={req.id}
              type="button"
              onClick={() => {
                onClose()
                onSelectReschedule(req)
              }}
              className="w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-stone-50/80"
            >
              <div className="min-w-0">
                <p className="font-sora text-xs sm:text-sm font-extrabold text-stone-900">
                  Reschedule Request · {req.id}
                </p>
                <p className="text-xs text-stone-700 truncate mt-0.5">
                  {req.animalId} ({req.animalName}) · Adjust to {formatDisplayDate(req.requestedDate)}
                </p>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  Requested: {formatDisplayDate(req.requestedAt.slice(0, 10))} · {req.requestedBy}
                </p>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold shrink-0 ${
                  req.status === 'Approved'
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : 'bg-[#F3E8FF] text-[#7E22CE]'
                }`}
              >
                {req.status === 'Approved' ? 'Approved' : 'Reschedule'}
              </span>
            </button>
          ))}

          {showFollowUps.length === 0 && showReschedules.length === 0 && (
            <p className="px-5 py-10 text-center text-xs text-stone-500">
              No veterinarian requests match this filter.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
