import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Dna,
  Droplets,
  Lock,
  MessageSquarePlus,
  Send,
  Thermometer,
} from 'lucide-react'
import AdminLayout from '../../components/layout/AdminLayout'
import KeeperPageHeader from '../../components/keeper/KeeperPageHeader'
import {
  fetchKeeperBreedingPreparations,
  submitKeeperBreedingObservation,
  toggleKeeperBreedingChecklist,
} from '../../services/keeperService'
import type { KeeperBreedingPreparationItem } from '../../types/keeper'

export default function BreedingPreparation() {
  const [pairs, setPairs] = useState<KeeperBreedingPreparationItem[]>([])
  const [selectedPairId, setSelectedPairId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [concernText, setConcernText] = useState('')
  const [concernPriority, setConcernPriority] = useState<'Normal' | 'Medium' | 'High'>('Normal')
  const [submittingConcern, setSubmittingConcern] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  const loadPreparations = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchKeeperBreedingPreparations()
      setPairs(data)
      setSelectedPairId((prev) =>
        prev && data.some((p) => p.pairId === prev) ? prev : data[0]?.pairId ?? null,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load breeding preparations.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void fetchKeeperBreedingPreparations()
      .then((data) => {
        if (!active) return
        setPairs(data)
        setSelectedPairId((prev) =>
          prev && data.some((p) => p.pairId === prev) ? prev : data[0]?.pairId ?? null,
        )
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load breeding preparations.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const selectedPair = pairs.find((p) => p.pairId === selectedPairId) ?? null

  const handleToggleItem = async (pairId: string, itemId: string, nextCompleted: boolean) => {
    setTogglingId(itemId)
    setFeedback(null)
    setError(null)
    try {
      const res = await toggleKeeperBreedingChecklist(pairId, itemId, nextCompleted)
      setPairs((prev) =>
        prev.map((p) => (p.pairId === pairId ? res.preparation : p)),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update checklist item.')
    } finally {
      setTogglingId(null)
    }
  }

  const handleSubmitConcern = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPair || concernText.trim().length < 4) return
    setSubmittingConcern(true)
    setError(null)
    setFeedback(null)
    try {
      await submitKeeperBreedingObservation(selectedPair.pairId, {
        concern: concernText.trim(),
        priority: concernPriority,
      })
      setConcernText('')
      setConcernPriority('Normal')
      setFeedback('Observation sent to Admin & Veterinary monitoring.')
      await loadPreparations()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit observation.')
    } finally {
      setSubmittingConcern(false)
    }
  }

  return (
    <AdminLayout>
      <KeeperPageHeader
        title="Breeding Preparation"
        subtitle="Admin-approved breeding pairs assigned to your enclosures and species preparation checklists."
        icon={<Dna className="w-5 h-5" />}
      />

      {error && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs sm:text-sm font-semibold text-[#DC2626]">
          {error}
        </div>
      )}

      {feedback && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] text-xs sm:text-sm font-semibold text-[#15803D] flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-bold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading && pairs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5ECE6] p-8 text-center text-sm text-[#6B7280]">
          Loading assigned breeding preparations...
        </div>
      ) : pairs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5ECE6] p-8 text-center">
          <Dna className="w-8 h-8 text-[#15803D] mx-auto mb-2" />
          <p className="text-sm font-bold text-[#111827]">No active breeding preparations assigned</p>
          <p className="text-xs text-[#6B7280] mt-1">
            Admin-approved breeding pairs assigned to your enclosures will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Assigned Admin-Approved Pairs */}
          <div className="lg:col-span-4 space-y-3">
            <div className="bg-white rounded-2xl border border-[#E5ECE6] p-4 shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-sm font-extrabold text-[#111827]">Assigned Breeding Pairs</h2>
                <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold">
                  {pairs.length} active
                </span>
              </div>

              <div className="space-y-2.5">
                {pairs.map((pair) => {
                  const doneCount = pair.checklist.filter((c) => c.completed).length
                  const isSelected = pair.pairId === selectedPair?.pairId
                  return (
                    <button
                      key={pair.pairId}
                      type="button"
                      onClick={() => setSelectedPairId(pair.pairId)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                        isSelected
                          ? 'bg-[#EEF9F0] border-[#15803D] shadow-xs'
                          : 'bg-white border-[#E5ECE6] hover:bg-[#FAFBF9]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#15803D]">
                          {pair.pairCode} · {pair.enclosureId}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-white border border-[#E5ECE6] text-[10px] font-bold text-[#374151]">
                          {pair.stage}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#111827] mt-1">{pair.species}</p>
                      <p className="text-xs text-[#6B7280] mt-0.5">
                        {pair.femaleName} ({pair.femaleId}) &amp; {pair.maleName} ({pair.maleId})
                      </p>
                      <div className="flex items-center justify-between mt-2.5 text-[11px]">
                        <span className="text-[#4B5563] font-medium">{pair.enclosureName}</span>
                        <span className="font-bold text-[#15803D] tabular-nums">
                          {doneCount}/{pair.checklist.length} ready
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>

              <div className="mt-3.5 pt-3 border-t border-[#F3F4F6] flex items-start gap-2 text-[11px] text-[#6B7280]">
                <Lock className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" />
                <span>
                  Breeding pairs and readiness approvals are managed exclusively by Admin and
                  Veterinary staff.
                </span>
              </div>
            </div>
          </div>

          {/* Right: Selected Pair Preparation Checklist & Observations */}
          {selectedPair && (
            <div className="lg:col-span-8 space-y-4">
              {/* Pair Summary Card */}
              <div className="bg-white rounded-2xl border border-[#E5ECE6] p-5 shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#F3F4F6]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-[#DCFCE7] text-[#15803D] font-mono text-xs font-bold">
                        {selectedPair.pairCode}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] text-[11px] font-bold">
                        Admin Status: {selectedPair.adminStatus}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FEF9C3] text-[#A16207] text-[11px] font-bold">
                        {selectedPair.readiness}
                      </span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-[#111827] mt-2">
                      {selectedPair.species} — {selectedPair.enclosureName}
                    </h2>
                    <p className="text-xs text-[#6B7280] mt-0.5">
                      {selectedPair.enclosureId} · {selectedPair.facilityName} · Approved by{' '}
                      {selectedPair.approvedBy}
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAFBF9] border border-[#E5ECE6] text-xs font-semibold text-[#374151] shrink-0">
                    <Calendar className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>Target: {selectedPair.targetDate}</span>
                  </div>
                </div>

                {/* Pair Animals + Climate Targets */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                  <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FAFBF9] border border-[#EAECE8]">
                    <img
                      src={selectedPair.femaleImage}
                      alt={selectedPair.femaleName}
                      className="w-10 h-10 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#6B7280]">Female</p>
                      <p className="text-sm font-bold text-[#111827] truncate">
                        {selectedPair.femaleName}
                      </p>
                      <p className="text-[11px] font-mono text-[#15803D]">{selectedPair.femaleId}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FAFBF9] border border-[#EAECE8]">
                    <img
                      src={selectedPair.maleImage}
                      alt={selectedPair.maleName}
                      className="w-10 h-10 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#6B7280]">Male</p>
                      <p className="text-sm font-bold text-[#111827] truncate">
                        {selectedPair.maleName}
                      </p>
                      <p className="text-[11px] font-mono text-[#15803D]">{selectedPair.maleId}</p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7] flex flex-col justify-center gap-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#15803D]">
                      <Thermometer className="w-3.5 h-3.5" />
                      <span>Temp: {selectedPair.temperatureRange}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#15803D]">
                      <Droplets className="w-3.5 h-3.5" />
                      <span>Humidity: {selectedPair.humidityRange}</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[#4B5563] mt-3.5 bg-[#FAFBF9] rounded-xl px-3.5 py-2.5 border border-[#EAECE8]">
                  <span className="font-bold text-[#111827]">Admin Note: </span>
                  {selectedPair.summary}
                </p>
              </div>

              {/* Preparation Checklist Card */}
              <div className="bg-white rounded-2xl border border-[#E5ECE6] shadow-[0_1px_4px_rgba(15,23,42,0.03)] overflow-hidden">
                <div className="px-5 py-3.5 bg-[#FAFBF9] border-b border-[#EAECE8] flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-[#111827]">
                    Preparation Checklist
                  </h3>
                  <span className="text-xs font-bold text-[#15803D] tabular-nums">
                    {selectedPair.checklist.filter((c) => c.completed).length} of{' '}
                    {selectedPair.checklist.length} completed
                  </span>
                </div>

                <div className="divide-y divide-[#F3F4F6]">
                  {selectedPair.checklist.map((item) => {
                    const isBusy = togglingId === item.id
                    return (
                      <div
                        key={item.id}
                        className="px-5 py-3.5 flex items-start justify-between gap-3 hover:bg-[#FAFBF9] transition-colors"
                      >
                        <label className="flex items-start gap-3 cursor-pointer flex-1 min-w-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleToggleItem(
                                selectedPair.pairId,
                                item.id,
                                !item.completed,
                              )
                            }
                            aria-label={`Toggle ${item.label}`}
                            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              item.completed
                                ? 'bg-[#15803D] border-[#15803D] text-white'
                                : 'border-[#CBD5E1] bg-white hover:border-[#15803D]'
                            }`}
                          >
                            {item.completed && <Check className="w-3.5 h-3.5 stroke-[2.8]" />}
                          </button>
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-semibold ${
                                item.completed ? 'line-through text-[#6B7280]' : 'text-[#111827]'
                              }`}
                            >
                              {item.label}
                            </p>
                            {item.completed && item.completedBy && (
                              <p className="text-[11px] text-[#15803D] font-medium mt-0.5">
                                Completed by {item.completedBy} · {item.completedAt}
                              </p>
                            )}
                          </div>
                        </label>

                        <span className="px-2 py-0.5 rounded-md bg-[#F3F4F6] text-[#4B5563] text-[11px] font-semibold shrink-0">
                          {item.category}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Submit Observation / Report Concern to Admin */}
              <div className="bg-white rounded-2xl border border-[#E5ECE6] p-5 shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
                <div className="flex items-center gap-2 mb-3">
                  <MessageSquarePlus className="w-4 h-4 text-[#15803D]" />
                  <h3 className="text-sm font-extrabold text-[#111827]">
                    Submit Observation or Concern to Admin
                  </h3>
                </div>

                <form onSubmit={(e) => void handleSubmitConcern(e)} className="space-y-3">
                  <textarea
                    rows={2}
                    maxLength={600}
                    value={concernText}
                    onChange={(e) => setConcernText(e.target.value)}
                    placeholder="Report pairing behavior, nesting activity, appetite changes, or habitat concerns..."
                    className="w-full rounded-xl border border-[#E5ECE6] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:bg-white"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#6B7280]">Priority:</span>
                      {(['Normal', 'Medium', 'High'] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setConcernPriority(lvl)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                            concernPriority === lvl
                              ? lvl === 'High'
                                ? 'bg-[#DC2626] text-white'
                                : lvl === 'Medium'
                                  ? 'bg-[#D97706] text-white'
                                  : 'bg-[#15803D] text-white'
                              : 'bg-[#F3F4F6] text-[#4B5563] hover:bg-[#E5E7EB]'
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>

                    <button
                      type="submit"
                      disabled={submittingConcern || concernText.trim().length < 4}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 text-white text-xs font-bold transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{submittingConcern ? 'Sending...' : 'Send to Admin'}</span>
                    </button>
                  </div>
                </form>

                {selectedPair.concerns.length > 0 && (
                  <div className="mt-4 pt-3.5 border-t border-[#F3F4F6] space-y-2">
                    <p className="text-xs font-bold text-[#6B7280]">Recent Keeper Reports</p>
                    {selectedPair.concerns.map((entry) => (
                      <div
                        key={entry.id}
                        className="p-3 rounded-xl bg-[#FAFBF9] border border-[#EAECE8] text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#111827] inline-flex items-center gap-1">
                            {entry.priority === 'High' && (
                              <AlertTriangle className="w-3.5 h-3.5 text-[#DC2626]" />
                            )}
                            {entry.reportedBy}
                          </span>
                          <span className="text-[#6B7280]">{entry.reportedAt}</span>
                        </div>
                        <p className="text-[#374151] mt-1">{entry.concern}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </AdminLayout>
  )
}
