import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Stethoscope,
  X,
  XCircle,
} from 'lucide-react'
import type {
  EnrichedVetSchedule,
  UrgentVetRequestRecord,
} from '../../../../types/healthBreeding'
import { updateVetSchedule } from '../../../../services/healthBreedingService'

interface ScheduleDetailModalProps {
  schedule: EnrichedVetSchedule
  urgentRequest: UrgentVetRequestRecord | null
  onClose: () => void
  onUpdated: (message: string) => Promise<void>
}

const TIME_SLOTS = [
  '08:00 AM',
  '08:30 AM',
  '09:00 AM',
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '01:00 PM',
  '01:30 PM',
  '02:00 PM',
  '02:30 PM',
  '03:00 PM',
  '03:30 PM',
  '04:00 PM',
  '04:30 PM',
]

function normalizeSlotValue(rawTime: string): string {
  const trimmed = rawTime.trim().toUpperCase()
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/.exec(trimmed)
  if (!match) return rawTime
  return `${match[1].padStart(2, '0')}:${match[2]} ${match[3]}`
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

export default function ScheduleDetailModal({
  schedule,
  urgentRequest,
  onClose,
  onUpdated,
}: ScheduleDetailModalProps) {
  const [editing, setEditing] = useState(false)
  const [scheduledDate, setScheduledDate] = useState(schedule.scheduledDate)
  const [scheduledTime, setScheduledTime] = useState(() =>
    normalizeSlotValue(schedule.scheduledTime),
  )
  const [remarks, setRemarks] = useState(schedule.remarks)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!scheduledDate) {
      setError('Select a valid date.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const formattedTime = scheduledTime.startsWith('0')
        ? scheduledTime.slice(1)
        : scheduledTime
      await updateVetSchedule(schedule.id, {
        scheduledDate,
        scheduledTime: formattedTime,
        remarks,
      })
      await onUpdated(`Updated schedule ${schedule.id} (${formatDisplayDate(scheduledDate)} · ${formattedTime}).`)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update schedule.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleStatusChange = async (statusOverride: 'Active' | 'Completed' | 'Cancelled') => {
    setSubmitting(true)
    setError(null)
    try {
      await updateVetSchedule(schedule.id, { statusOverride })
      const label =
        statusOverride === 'Completed'
          ? 'completed'
          : statusOverride === 'Cancelled'
            ? 'cancelled'
            : 'reactivated'
      await onUpdated(`Schedule ${schedule.id} marked as ${label}.`)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update schedule status.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div
        className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="schedule-detail-title"
        className="relative z-10 w-full max-w-2xl max-h-[92vh] bg-white rounded-2xl border border-stone-200 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-stone-100 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  id="schedule-detail-title"
                  className="font-sora text-base sm:text-lg font-extrabold text-stone-900 tabular-nums"
                >
                  {schedule.id}
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    schedule.scheduleType === 'Urgent'
                      ? 'bg-[#FDE8E8] text-[#B91C1C]'
                      : 'bg-[#DCFCE7] text-[#15803D]'
                  }`}
                >
                  {schedule.scheduleType}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    schedule.status === 'Overdue'
                      ? 'bg-[#FDE8E8] text-[#B91C1C]'
                      : schedule.status === 'Due'
                        ? 'bg-[#FBF0D9] text-[#A16207]'
                        : schedule.status === 'Cancelled'
                          ? 'bg-stone-100 text-stone-500'
                          : 'bg-[#DCFCE7] text-[#15803D]'
                  }`}
                >
                  {schedule.status}
                </span>
              </div>
              <p className="text-xs text-stone-500 mt-0.5">
                {formatDisplayDate(schedule.scheduledDate)} · {schedule.scheduledTime} · Created by{' '}
                {schedule.createdBy}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close schedule details"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Urgent Triage Link Notice (when Urgent) */}
          {schedule.scheduleType === 'Urgent' && (
            <div className="rounded-xl bg-[#FDEEEF] border border-[#F8D0D3] px-3.5 py-2.5 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#B91C1C] mt-0.5 shrink-0" />
              <div className="text-xs text-[#7F1D1D]">
                <p className="font-bold">
                  Urgent Veterinary Request Workflow{' '}
                  {urgentRequest ? `(${urgentRequest.id})` : ''}
                </p>
                <p className="mt-0.5 text-[#991B1B]">
                  High-priority clinical triage active ({urgentRequest?.triageStatus ?? 'Pending Vet Triage'}). Separate from standard routine checkup queues.
                </p>
              </div>
            </div>
          )}

          {/* Remarks & Timing Summary */}
          <div className="rounded-xl bg-stone-50 border border-stone-200/70 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-800">
                <FileText className="w-3.5 h-3.5 text-[#15803D]" />
                Clinical Remarks
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600 tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-[#15803D]" />
                {formatDisplayDate(schedule.scheduledDate)} · {schedule.scheduledTime}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
              {schedule.remarks || 'No additional remarks provided.'}
            </p>
          </div>

          {/* Individual Animal Records */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-sora text-xs font-extrabold uppercase tracking-wider text-stone-500">
                Assigned Animals ({schedule.animals.length})
              </h3>
              <span className="text-[11px] font-medium text-[#15803D]">
                Individual medical &amp; examination records maintained
              </span>
            </div>

            <div className="divide-y divide-stone-100 rounded-xl border border-stone-200/80 overflow-hidden bg-white">
              {schedule.animals.map((animal) => (
                <div
                  key={animal.id}
                  className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-stone-50/50"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={animal.image}
                      alt={animal.species}
                      className="w-11 h-9 rounded-lg object-cover border border-stone-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-sora text-xs sm:text-sm font-bold text-stone-900 truncate">
                        {animal.id} · {animal.name}
                      </p>
                      <p className="text-[11px] text-stone-500 truncate">
                        {animal.species}
                        {animal.facilityName ? ` · ${animal.facilityName}` : ''}
                        {animal.enclosureId ? ` (${animal.enclosureId})` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    {animal.examinationId && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold tabular-nums">
                        <ClipboardCheck className="w-3 h-3" />
                        {animal.examinationId} · {animal.examinationStatus}
                      </span>
                    )}
                    {animal.caseId && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[11px] font-bold tabular-nums">
                        {animal.caseId}
                      </span>
                    )}
                    <Link
                      to={`/admin/animals/${encodeURIComponent(animal.id)}`}
                      onClick={onClose}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-stone-200 text-[11px] font-semibold text-stone-700 hover:bg-stone-50"
                    >
                      <span>Profile</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Inline Reschedule Editor */}
          {editing && (
            <form
              onSubmit={handleSaveEdit}
              className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 space-y-3"
            >
              <p className="font-sora text-xs font-extrabold text-[#15803D]">
                Reschedule Checkup Date &amp; Time
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    New Date
                  </label>
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    New Time
                  </label>
                  <select
                    value={TIME_SLOTS.includes(scheduledTime) ? scheduledTime : '09:00 AM'}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot.startsWith('0') ? slot.slice(1) : slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">
                  Updated Remarks
                </label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold"
                >
                  {submitting ? 'Saving...' : 'Save Schedule'}
                </button>
              </div>
            </form>
          )}

          {error && (
            <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-stone-100 bg-stone-50/70 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {schedule.status !== 'Cancelled' && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleStatusChange('Cancelled')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-xs font-semibold text-stone-700 transition-colors"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Cancel Schedule</span>
              </button>
            )}
            {schedule.status === 'Cancelled' && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleStatusChange('Active')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-200 hover:bg-emerald-50 text-xs font-semibold text-[#15803D]"
              >
                <span>Reactivate</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {schedule.status !== 'Completed' && schedule.status !== 'Cancelled' && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleStatusChange('Completed')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#DCFCE7] hover:bg-[#DCFCE7] text-[#15803D] text-xs font-bold transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark Completed</span>
              </button>
            )}
            {!editing && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold shadow-xs transition-colors"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Reschedule Date/Time</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
