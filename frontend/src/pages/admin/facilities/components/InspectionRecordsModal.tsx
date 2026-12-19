import { useEffect, useState } from 'react'
import { Calendar, ClipboardList, Plus, X } from 'lucide-react'
import type {
  CreateInspectionPayload,
  EnclosureCondition,
  EnrichedEnclosure,
  InspectionRecord,
} from '../../../../types/enclosure'
import {
  createInspectionRecord,
  fetchInspectionRecords,
} from '../../../../services/enclosureService'

interface InspectionRecordsModalProps {
  enclosure: EnrichedEnclosure
  onClose: () => void
  onInspectionLogged: () => Promise<void> | void
}

export default function InspectionRecordsModal({
  enclosure,
  onClose,
  onInspectionLogged,
}: InspectionRecordsModalProps) {
  const [records, setRecords] = useState<InspectionRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [condition, setCondition] = useState<EnclosureCondition>(enclosure.condition)
  const [findings, setFindings] = useState('')
  const [actionTaken, setActionTaken] = useState('')
  const [nextInspectionDate, setNextInspectionDate] = useState(enclosure.nextInspectionDate)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    void fetchInspectionRecords(enclosure.id)
      .then((list) => {
        if (active) setRecords(Array.isArray(list) ? list : [])
      })
      .catch(() => {
        if (active) setError('Unable to load inspection records.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [enclosure.id])

  const handleLogInspection = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!findings.trim()) {
      setError('Inspection findings are required.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const payload: CreateInspectionPayload = {
        condition,
        findings: findings.trim(),
        actionTaken: actionTaken.trim() || 'Routine maintenance check logged.',
        inspectedBy: 'Facility Admin',
        nextInspectionDate: nextInspectionDate || undefined,
      }
      const res = await createInspectionRecord(enclosure.id, payload)
      setRecords((prev) => [res.inspection, ...prev])
      setFindings('')
      setActionTaken('')
      setShowAddForm(false)
      await onInspectionLogged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save inspection record.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="fixed inset-0 bg-stone-950/45 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full sm:max-w-xl bg-white rounded-t-2xl sm:rounded-2xl border border-stone-200 shadow-2xl overflow-hidden max-h-[88vh] flex flex-col">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#F0FDF4] text-[#15803D] flex items-center justify-center">
              <ClipboardList className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-sora text-base font-bold text-stone-900">
                Inspection Records · {enclosure.id}
              </h2>
              <p className="text-xs text-stone-500">{enclosure.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Inspection</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close inspection records"
              className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          {showAddForm && (
            <form
              onSubmit={(e) => void handleLogInspection(e)}
              className="p-4 rounded-xl bg-[#F7F9F7] border border-stone-200/80 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                    Condition
                  </label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value as EnclosureCondition)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs focus:outline-none focus:border-[#15803D]"
                  >
                    <option value="Good">Good</option>
                    <option value="Needs Attention">Needs Attention</option>
                    <option value="Requires Repair">Requires Repair</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                    Next Inspection Date
                  </label>
                  <input
                    type="date"
                    value={nextInspectionDate}
                    onChange={(e) => setNextInspectionDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs focus:outline-none focus:border-[#15803D]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                  Findings
                </label>
                <input
                  type="text"
                  value={findings}
                  onChange={(e) => setFindings(e.target.value)}
                  placeholder="Describe temperature, humidity, structure, or sanitation notes..."
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs focus:outline-none focus:border-[#15803D]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                  Action Taken
                </label>
                <input
                  type="text"
                  value={actionTaken}
                  onChange={(e) => setActionTaken(e.target.value)}
                  placeholder="e.g. Adjusted misting interval and wiped glass seals"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs focus:outline-none focus:border-[#15803D]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-semibold text-stone-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-3.5 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-semibold"
                >
                  {submitting ? 'Saving...' : 'Save Record'}
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <div className="space-y-3">
              {[0, 1].map((i) => (
                <div key={i} className="h-24 rounded-xl bg-stone-100 animate-pulse" />
              ))}
            </div>
          ) : records.length === 0 ? (
            <p className="text-sm text-stone-500 py-8 text-center">
              No inspection records logged for {enclosure.id} yet.
            </p>
          ) : (
            <div className="space-y-3">
              {records.map((rec) => (
                <div
                  key={rec.id}
                  className="p-4 rounded-xl border border-stone-200/80 bg-white space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-900 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-[#15803D]" />
                      {rec.inspectionDate}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        rec.condition === 'Good'
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : rec.condition === 'Needs Attention'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {rec.condition}
                    </span>
                  </div>

                  <div className="text-xs space-y-1">
                    <p className="text-stone-800">
                      <span className="font-semibold text-stone-600">Findings:</span> {rec.findings}
                    </p>
                    <p className="text-stone-700">
                      <span className="font-semibold text-stone-600">Action Taken:</span>{' '}
                      {rec.actionTaken}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500">
                    <span>Inspected by: {rec.inspectedBy}</span>
                    {rec.nextInspectionDate && (
                      <span className="tabular-nums">
                        Next Inspection: {rec.nextInspectionDate}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
