import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Droplets,
  Thermometer,
  Trees,
  Wrench,
  X,
} from 'lucide-react'
import AdminLayout from '../../components/layout/AdminLayout'
import KeeperPageHeader from '../../components/keeper/KeeperPageHeader'
import {
  fetchKeeperEnclosures,
  recordEnclosureCondition,
  reportEnclosureMaintenance,
} from '../../services/keeperService'
import type { KeeperEnclosureSummary } from '../../types/keeper'

export default function KeeperEnclosuresPage() {
  const [enclosures, setEnclosures] = useState<KeeperEnclosureSummary[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  // Climate form state
  const [tempInput, setTempInput] = useState('')
  const [humidityInput, setHumidityInput] = useState('')
  const [notesInput, setNotesInput] = useState('')
  const [savingReading, setSavingReading] = useState(false)

  // Maintenance modal state
  const [maintenanceTarget, setMaintenanceTarget] = useState<KeeperEnclosureSummary | null>(null)
  const [maintenanceIssue, setMaintenanceIssue] = useState('')
  const [savingMaintenance, setSavingMaintenance] = useState(false)

  const loadEnclosures = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchKeeperEnclosures()
      setEnclosures(data)
      setSelectedId((prev) =>
        prev && data.some((e) => e.id === prev) ? prev : data[0]?.id ?? null,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load assigned enclosures.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void fetchKeeperEnclosures()
      .then((data) => {
        if (!active) return
        setEnclosures(data)
        setSelectedId((prev) =>
          prev && data.some((e) => e.id === prev) ? prev : data[0]?.id ?? null,
        )
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load assigned enclosures.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const selectedEnclosure = enclosures.find((e) => e.id === selectedId) ?? null

  const handleLogCondition = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedEnclosure) return
    const tempVal = Number(tempInput)
    const humVal = Number(humidityInput)
    if (!Number.isFinite(tempVal) || !Number.isFinite(humVal)) {
      setError('Please enter valid numeric temperature and humidity values.')
      return
    }
    setSavingReading(true)
    setError(null)
    setFeedback(null)
    try {
      const res = await recordEnclosureCondition(selectedEnclosure.id, {
        temperatureC: tempVal,
        humidityPct: humVal,
        notes: notesInput.trim() || undefined,
      })
      setEnclosures((prev) =>
        prev.map((enc) => (enc.id === selectedEnclosure.id ? res.enclosure : enc)),
      )
      setTempInput('')
      setHumidityInput('')
      setNotesInput('')
      setFeedback(
        `Logged ${res.log.temperatureC}°C and ${res.log.humidityPct}% RH (${res.log.overallStatus}).`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save condition check.')
    } finally {
      setSavingReading(false)
    }
  }

  const handleSubmitMaintenance = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!maintenanceTarget || maintenanceIssue.trim().length < 4) return
    setSavingMaintenance(true)
    setError(null)
    setFeedback(null)
    try {
      await reportEnclosureMaintenance(maintenanceTarget.id, maintenanceIssue.trim())
      setFeedback(`Maintenance concern reported for ${maintenanceTarget.id} and synced to Admin.`)
      setMaintenanceTarget(null)
      setMaintenanceIssue('')
      await loadEnclosures()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit maintenance report.')
    } finally {
      setSavingMaintenance(false)
    }
  }

  return (
    <AdminLayout>
      <KeeperPageHeader
        title="Enclosures"
        subtitle="Monitor temperature and humidity against species care ranges and report habitat maintenance."
        icon={<Trees className="w-5 h-5" />}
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

      {loading && enclosures.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5ECE6] p-8 text-center text-sm text-[#6B7280]">
          Loading your assigned enclosures...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Assigned Enclosures List */}
          <div className="lg:col-span-5 space-y-2.5">
            {enclosures.map((enc) => {
              const isSelected = enc.id === selectedEnclosure?.id
              const outOfRange = enc.latestReading?.overallStatus === 'Out of Range'
              return (
                <button
                  key={enc.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(enc.id)
                    setError(null)
                  }}
                  className={`w-full text-left p-4 rounded-2xl border transition-all ${
                    isSelected
                      ? 'bg-[#EEF9F0] border-[#15803D] shadow-xs'
                      : 'bg-white border-[#E5ECE6] hover:bg-[#FAFBF9]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={enc.image}
                      alt={enc.name}
                      className="w-14 h-14 rounded-xl object-cover border border-[#E5ECE6] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#15803D]">
                          {enc.id}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            outOfRange || enc.condition !== 'Good'
                              ? 'bg-[#FEE2E2] text-[#DC2626]'
                              : 'bg-[#DCFCE7] text-[#15803D]'
                          }`}
                        >
                          {outOfRange
                            ? 'Out of Range'
                            : enc.latestReading
                              ? 'Within Range'
                              : enc.condition}
                        </span>
                      </div>
                      <h2 className="text-sm font-bold text-[#111827] mt-0.5 truncate">
                        {enc.name}
                      </h2>
                      <p className="text-xs text-[#6B7280] truncate">
                        {enc.speciesNames.join(', ') || 'No species assigned'} · {enc.assignedCount}/
                        {enc.capacity} animals
                      </p>

                      <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] font-semibold text-[#374151]">
                        <span className="inline-flex items-center gap-1">
                          <Thermometer className="w-3.5 h-3.5 text-[#15803D]" />
                          {enc.latestReading ? `${enc.latestReading.temperatureC}°C` : '—'}
                          <span className="text-[#6B7280] font-normal">
                            ({enc.targetTempLabel})
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Droplets className="w-3.5 h-3.5 text-[#15803D]" />
                          {enc.latestReading ? `${enc.latestReading.humidityPct}%` : '—'}
                          <span className="text-[#6B7280] font-normal">
                            ({enc.targetHumidityLabel})
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Right: Selected Enclosure Climate Monitoring & Maintenance */}
          {selectedEnclosure && (
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white rounded-2xl border border-[#E5ECE6] p-5 shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F3F4F6]">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#DCFCE7] text-[#15803D] font-mono text-xs font-bold">
                        {selectedEnclosure.id}
                      </span>
                      <span className="text-xs font-semibold text-[#6B7280]">
                        {selectedEnclosure.facilityName}
                      </span>
                    </div>
                    <h2 className="text-lg font-extrabold text-[#111827] mt-1">
                      {selectedEnclosure.name}
                    </h2>
                    <p className="text-xs text-[#6B7280]">
                      {selectedEnclosure.assignedCount} assigned animals ·{' '}
                      {selectedEnclosure.speciesNames.join(', ') || 'Unoccupied'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setMaintenanceTarget(selectedEnclosure)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] text-xs font-bold transition-colors shrink-0"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>Report Maintenance</span>
                  </button>
                </div>

                {/* Target Ranges from Admin Species Care Template */}
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <div className="p-3.5 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7]">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#166534]">
                      <Thermometer className="w-4 h-4 text-[#15803D]" />
                      <span>Target Temperature</span>
                    </div>
                    <p className="text-lg font-extrabold text-[#111827] mt-1 tabular-nums">
                      {selectedEnclosure.targetTempLabel}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7]">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#166534]">
                      <Droplets className="w-4 h-4 text-[#15803D]" />
                      <span>Target Humidity</span>
                    </div>
                    <p className="text-lg font-extrabold text-[#111827] mt-1 tabular-nums">
                      {selectedEnclosure.targetHumidityLabel}
                    </p>
                  </div>
                </div>

                {/* Simple Record Temperature & Humidity Form */}
                <form
                  onSubmit={(e) => void handleLogCondition(e)}
                  className="mt-4 pt-4 border-t border-[#F3F4F6] space-y-3"
                >
                  <h3 className="text-sm font-extrabold text-[#111827]">
                    Log Condition Check
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#374151] mb-1">
                        Actual Temperature (°C)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min={-10}
                        max={65}
                        required
                        value={tempInput}
                        onChange={(e) => setTempInput(e.target.value)}
                        placeholder={`e.g. ${selectedEnclosure.targetTempMin}`}
                        className="w-full rounded-xl border border-[#E5ECE6] bg-[#FAFBF9] px-3.5 py-2.5 text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#374151] mb-1">
                        Actual Humidity (%)
                      </label>
                      <input
                        type="number"
                        step="1"
                        min={0}
                        max={100}
                        required
                        value={humidityInput}
                        onChange={(e) => setHumidityInput(e.target.value)}
                        placeholder={`e.g. ${selectedEnclosure.targetHumidityMin}`}
                        className="w-full rounded-xl border border-[#E5ECE6] bg-[#FAFBF9] px-3.5 py-2.5 text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">
                      Note (optional)
                    </label>
                    <input
                      type="text"
                      maxLength={300}
                      value={notesInput}
                      onChange={(e) => setNotesInput(e.target.value)}
                      placeholder="e.g. Misted habitat, checked heat lamp..."
                      className="w-full rounded-xl border border-[#E5ECE6] bg-[#FAFBF9] px-3.5 py-2 text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:bg-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingReading}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-bold transition-colors"
                  >
                    {savingReading ? 'Saving Reading...' : 'Save Condition Reading'}
                  </button>
                </form>
              </div>

              {/* Recent Condition Check History */}
              <div className="bg-white rounded-2xl border border-[#E5ECE6] shadow-[0_1px_4px_rgba(15,23,42,0.03)] overflow-hidden">
                <div className="px-5 py-3.5 bg-[#FAFBF9] border-b border-[#EAECE8] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#15803D]" />
                  <h3 className="text-sm font-extrabold text-[#111827]">
                    Recent Condition Checks
                  </h3>
                </div>

                {selectedEnclosure.recentReadings.length === 0 ? (
                  <p className="p-5 text-xs text-[#6B7280]">No readings logged yet.</p>
                ) : (
                  <div className="divide-y divide-[#F3F4F6]">
                    {selectedEnclosure.recentReadings.map((log) => (
                      <div
                        key={log.id}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#111827] tabular-nums">
                            <span>{log.temperatureC}°C</span>
                            <span className="text-[#CBD5E1]">·</span>
                            <span>{log.humidityPct}% RH</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                log.overallStatus === 'Within Range'
                                  ? 'bg-[#DCFCE7] text-[#15803D]'
                                  : 'bg-[#FEE2E2] text-[#DC2626]'
                              }`}
                            >
                              {log.overallStatus}
                            </span>
                          </div>
                          {log.notes && (
                            <p className="text-xs text-[#4B5563] mt-0.5">{log.notes}</p>
                          )}
                        </div>
                        <div className="text-[11px] text-[#6B7280] sm:text-right">
                          <p className="font-semibold text-[#374151]">{log.recordedBy}</p>
                          <p>{log.recordedAt}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Maintenance Concern Modal */}
      {maintenanceTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/40 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl border border-[#E5ECE6] shadow-xl max-w-md w-full p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-[#111827]">
                    Report Maintenance Concern
                  </h3>
                  <p className="text-xs text-[#6B7280]">
                    {maintenanceTarget.id} · {maintenanceTarget.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMaintenanceTarget(null)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmitMaintenance(e)} className="space-y-3">
              <textarea
                rows={3}
                required
                maxLength={600}
                value={maintenanceIssue}
                onChange={(e) => setMaintenanceIssue(e.target.value)}
                placeholder="Describe faulty heat lamps, misting nozzles, locks, mesh damage, or sanitation needs..."
                className="w-full rounded-xl border border-[#E5ECE6] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:bg-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMaintenanceTarget(null)}
                  className="px-4 py-2 rounded-xl border border-[#E5ECE6] text-xs font-bold text-[#374151] hover:bg-[#F7F9F7]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingMaintenance || maintenanceIssue.trim().length < 4}
                  className="px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-50 text-white text-xs font-bold"
                >
                  {savingMaintenance ? 'Submitting...' : 'Submit to Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
