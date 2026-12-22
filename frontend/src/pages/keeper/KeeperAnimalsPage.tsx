import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  HeartPulse,
  Lock,
  MessageSquarePlus,
  PawPrint,
  Search,
  Send,
  Thermometer,
  Utensils,
  X,
} from 'lucide-react'
import AdminLayout from '../../components/layout/AdminLayout'
import KeeperPageHeader from '../../components/keeper/KeeperPageHeader'
import { fetchKeeperAnimals, submitAnimalObservation } from '../../services/keeperService'
import type { KeeperAnimalView } from '../../types/keeper'

function getHealthBadge(status: string) {
  const lower = status.toLowerCase()
  if (lower.includes('critical') || lower.includes('injured')) {
    return 'bg-[#FEE2E2] text-[#DC2626]'
  }
  if (lower.includes('treatment') || lower.includes('observation') || lower.includes('quarantine')) {
    return 'bg-[#FEF9C3] text-[#A16207]'
  }
  return 'bg-[#DCFCE7] text-[#15803D]'
}

export default function KeeperAnimalsPage() {
  const [animals, setAnimals] = useState<KeeperAnimalView[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [enclosureFilter, setEnclosureFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  // Observation modal state
  const [reportModalOpen, setReportModalOpen] = useState(false)
  const [concernText, setConcernText] = useState('')
  const [priority, setPriority] = useState<'Normal' | 'Medium' | 'High'>('Normal')
  const [submitting, setSubmitting] = useState(false)

  const loadAnimals = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchKeeperAnimals()
      setAnimals(data)
      setSelectedId((prev) =>
        prev && data.some((a) => a.id === prev) ? prev : data[0]?.id ?? null,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load assigned animals.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void fetchKeeperAnimals()
      .then((data) => {
        if (!active) return
        setAnimals(data)
        setSelectedId((prev) =>
          prev && data.some((a) => a.id === prev) ? prev : data[0]?.id ?? null,
        )
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load assigned animals.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const enclosureOptions = useMemo(() => {
    const map = new Map<string, string>()
    for (const a of animals) {
      if (a.enclosureId) map.set(a.enclosureId, a.enclosureName || a.enclosureId)
    }
    return Array.from(map.entries())
  }, [animals])

  const filteredAnimals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return animals.filter((a) => {
      if (enclosureFilter !== 'ALL' && a.enclosureId !== enclosureFilter) return false
      if (!q) return true
      return (
        a.id.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.species.toLowerCase().includes(q) ||
        a.scientificName.toLowerCase().includes(q)
      )
    })
  }, [animals, enclosureFilter, searchQuery])

  const selectedAnimal =
    filteredAnimals.find((a) => a.id === selectedId) ?? filteredAnimals[0] ?? null

  const activeFeedingRow = useMemo(() => {
    if (!selectedAnimal?.careTemplate) return null
    return (
      selectedAnimal.careTemplate.feedingGuide.find(
        (r) => r.ageGroup === selectedAnimal.ageGroup,
      ) ?? selectedAnimal.careTemplate.feedingGuide[0]
    )
  }, [selectedAnimal])

  const handleSubmitObservation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedAnimal || concernText.trim().length < 4) return
    setSubmitting(true)
    setError(null)
    setFeedback(null)
    try {
      await submitAnimalObservation({
        animalId: selectedAnimal.id,
        concern: concernText.trim(),
        priority,
      })
      setReportModalOpen(false)
      setConcernText('')
      setPriority('Normal')
      setFeedback(
        `Observation for ${selectedAnimal.id} (${selectedAnimal.name}) submitted to Admin & Vet monitoring.`,
      )
      await loadAnimals()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit observation.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AdminLayout>
      <KeeperPageHeader
        title="Animals"
        subtitle="Read-only records, care instructions, and health reporting for animals in your assigned enclosures."
        icon={<PawPrint className="w-5 h-5" />}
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

      {/* Search & Enclosure Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Animal ID, name, or species..."
            className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-[#E5ECE6] text-xs sm:text-sm font-medium text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25"
          />
        </div>

        <select
          aria-label="Filter animals by enclosure"
          value={enclosureFilter}
          onChange={(e) => setEnclosureFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl bg-white border border-[#E5ECE6] text-xs font-semibold text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25"
        >
          <option value="ALL">All Assigned Enclosures ({animals.length} animals)</option>
          {enclosureOptions.map(([id, name]) => (
            <option key={id} value={id}>
              {id} · {name}
            </option>
          ))}
        </select>
      </div>

      {loading && animals.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5ECE6] p-8 text-center text-sm text-[#6B7280]">
          Loading assigned animals...
        </div>
      ) : filteredAnimals.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5ECE6] p-8 text-center text-sm text-[#6B7280]">
          No assigned animals match your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Assigned Animals List */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E5ECE6] shadow-[0_1px_4px_rgba(15,23,42,0.03)] overflow-hidden">
            <div className="px-4 py-3 bg-[#FAFBF9] border-b border-[#EAECE8] flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#111827]">
                Assigned Animals ({filteredAnimals.length})
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B7280]">
                <Lock className="w-3 h-3 text-[#15803D]" />
                Read-only
              </span>
            </div>

            <div className="divide-y divide-[#F3F4F6] max-h-[640px] overflow-y-auto">
              {filteredAnimals.map((animal) => {
                const isSelected = animal.id === selectedAnimal?.id
                return (
                  <button
                    key={animal.id}
                    type="button"
                    onClick={() => setSelectedId(animal.id)}
                    className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors ${
                      isSelected ? 'bg-[#EEF9F0]' : 'hover:bg-[#FAFBF9]'
                    }`}
                  >
                    <img
                      src={animal.image}
                      alt={animal.name}
                      className="w-11 h-11 rounded-xl object-cover border border-[#E5ECE6] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#15803D]">
                          {animal.id}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getHealthBadge(
                            animal.healthStatus,
                          )}`}
                        >
                          {animal.healthStatus}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#111827] truncate">
                        {animal.species}
                        {animal.name && animal.name !== animal.id ? ` · ${animal.name}` : ''}
                      </p>
                      <p className="text-[11px] text-[#6B7280] truncate">
                        {animal.enclosureId} · {animal.ageGroup} · {animal.sex}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right: Selected Animal Profile (Read-Only + Care Instructions + Report Concern) */}
          {selectedAnimal && (
            <div className="lg:col-span-7 space-y-4">
              {/* Overview Card */}
              <div className="bg-white rounded-2xl border border-[#E5ECE6] p-5 shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <img
                      src={selectedAnimal.image}
                      alt={selectedAnimal.name}
                      className="w-20 h-20 rounded-2xl object-cover border border-[#E5ECE6] shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-[#DCFCE7] text-[#15803D] font-mono text-xs font-bold">
                          {selectedAnimal.id}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${getHealthBadge(
                            selectedAnimal.healthStatus,
                          )}`}
                        >
                          {selectedAnimal.healthStatus}
                        </span>
                      </div>
                      <h2 className="text-xl font-extrabold text-[#111827] mt-1">
                        {selectedAnimal.species}
                      </h2>
                      <p className="text-xs italic text-[#6B7280]">
                        {selectedAnimal.scientificName}
                        {selectedAnimal.name && selectedAnimal.name !== selectedAnimal.id
                          ? ` · ${selectedAnimal.name}`
                          : ''}
                      </p>
                      <p className="text-xs font-semibold text-[#374151] mt-1">
                        {selectedAnimal.enclosureId} · {selectedAnimal.enclosureName}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setReportModalOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold transition-colors shrink-0"
                  >
                    <MessageSquarePlus className="w-4 h-4" />
                    <span>Report Concern</span>
                  </button>
                </div>

                {/* Compact Details Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4 pt-4 border-t border-[#F3F4F6]">
                  <div className="p-2.5 rounded-xl bg-[#FAFBF9] border border-[#EAECE8]">
                    <p className="text-[11px] font-semibold text-[#6B7280]">Age Group</p>
                    <p className="text-sm font-bold text-[#111827] mt-0.5">
                      {selectedAnimal.ageGroup} ({selectedAnimal.lifeStage})
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAFBF9] border border-[#EAECE8]">
                    <p className="text-[11px] font-semibold text-[#6B7280]">Sex / Morph</p>
                    <p className="text-sm font-bold text-[#111827] mt-0.5 truncate">
                      {selectedAnimal.sex} · {selectedAnimal.morph}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAFBF9] border border-[#EAECE8]">
                    <p className="text-[11px] font-semibold text-[#6B7280]">Latest Weight</p>
                    <p className="text-sm font-bold text-[#111827] mt-0.5 tabular-nums">
                      {selectedAnimal.weightKg !== null ? `${selectedAnimal.weightKg} kg` : '—'}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAFBF9] border border-[#EAECE8]">
                    <p className="text-[11px] font-semibold text-[#6B7280]">Latest Length</p>
                    <p className="text-sm font-bold text-[#111827] mt-0.5 tabular-nums">
                      {selectedAnimal.lengthCm !== null ? `${selectedAnimal.lengthCm} cm` : '—'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Relevant Care Instructions from Species Care Template */}
              {selectedAnimal.careTemplate && (
                <div className="bg-white rounded-2xl border border-[#E5ECE6] p-5 shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
                  <div className="flex items-center gap-2 mb-3">
                    <Utensils className="w-4 h-4 text-[#15803D]" />
                    <h3 className="text-sm font-extrabold text-[#111827]">
                      Species Care Instructions ({selectedAnimal.ageGroup})
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                    <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7] flex items-center gap-2.5">
                      <Thermometer className="w-4 h-4 text-[#15803D] shrink-0" />
                      <div>
                        <p className="text-[11px] font-semibold text-[#166534]">Temperature Range</p>
                        <p className="text-sm font-extrabold text-[#111827]">
                          {selectedAnimal.careTemplate.enclosureConditions.temperatureRange}
                        </p>
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7] flex items-center gap-2.5">
                      <Droplets className="w-4 h-4 text-[#15803D] shrink-0" />
                      <div>
                        <p className="text-[11px] font-semibold text-[#166534]">Humidity Range</p>
                        <p className="text-sm font-extrabold text-[#111827]">
                          {selectedAnimal.careTemplate.enclosureConditions.humidityRange}
                        </p>
                      </div>
                    </div>
                  </div>

                  {activeFeedingRow && (
                    <div className="p-3.5 rounded-xl bg-[#FAFBF9] border border-[#EAECE8] text-xs space-y-1.5">
                      <p className="text-[#111827]">
                        <strong>Food:</strong> {activeFeedingRow.foodName} (
                        {activeFeedingRow.foodQuantity}) —{' '}
                        <span className="text-[#15803D] font-bold">
                          {activeFeedingRow.feedingDays}
                        </span>
                      </p>
                      <p className="text-[#111827]">
                        <strong>Supplement:</strong> {activeFeedingRow.supplementName}{' '}
                        {activeFeedingRow.supplementQuantity &&
                        activeFeedingRow.supplementQuantity !== '—'
                          ? `(${activeFeedingRow.supplementQuantity})`
                          : ''}{' '}
                        —{' '}
                        <span className="text-[#15803D] font-bold">
                          {activeFeedingRow.supplementDays}
                        </span>
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Read-Only Medical Summary & Keeper Observations */}
              <div className="bg-white rounded-2xl border border-[#E5ECE6] p-5 shadow-[0_1px_4px_rgba(15,23,42,0.03)] space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <HeartPulse className="w-4 h-4 text-[#15803D]" />
                    <h3 className="text-sm font-extrabold text-[#111827]">
                      Medical Summary &amp; Care Alerts
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold text-[#6B7280]">
                    Managed by Vet &amp; Admin
                  </span>
                </div>

                {selectedAnimal.activeMedicalSummary.length === 0 &&
                selectedAnimal.activeTreatments.length === 0 ? (
                  <p className="text-xs text-[#6B7280]">
                    No active veterinary cases or special treatment instructions.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {selectedAnimal.activeTreatments.map((tr) => (
                      <div
                        key={tr.id}
                        className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs"
                      >
                        <p className="font-bold text-[#92400E]">
                          Active Treatment: {tr.medication} ({tr.dosage} · {tr.frequency})
                        </p>
                        <p className="text-[#78350F] mt-0.5">{tr.instructions}</p>
                      </div>
                    ))}

                    {selectedAnimal.activeMedicalSummary.map((mc) => (
                      <div
                        key={mc.id}
                        className="p-3 rounded-xl bg-[#FAFBF9] border border-[#EAECE8] text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#111827]">
                            {mc.id} · {mc.status}
                          </span>
                          <span className="text-[#6B7280]">{mc.attendingVet}</span>
                        </div>
                        <p className="text-[#374151] mt-1">{mc.reportedConcern}</p>
                        {mc.diagnosis && (
                          <p className="text-[#6B7280] mt-0.5">Diagnosis: {mc.diagnosis}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {selectedAnimal.recentObservations.length > 0 && (
                  <div className="pt-3 border-t border-[#F3F4F6] space-y-2">
                    <p className="text-xs font-bold text-[#6B7280]">Recent Keeper Observations</p>
                    {selectedAnimal.recentObservations.map((obs) => (
                      <div
                        key={obs.id}
                        className="p-3 rounded-xl bg-[#FAFBF9] border border-[#EAECE8] text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#111827] inline-flex items-center gap-1">
                            {obs.priority === 'High' && (
                              <AlertTriangle className="w-3.5 h-3.5 text-[#DC2626]" />
                            )}
                            {obs.reportedByKeeper}
                          </span>
                          <span className="text-[11px] text-[#6B7280]">{obs.status}</span>
                        </div>
                        <p className="text-[#374151] mt-1">{obs.concern}</p>
                        <p className="text-[11px] text-[#9CA3AF] mt-0.5">{obs.reportedAt}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Submit Health Observation Modal */}
      {reportModalOpen && selectedAnimal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/40 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl border border-[#E5ECE6] shadow-xl max-w-md w-full p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#111827]">
                  Submit Observation / Health Concern
                </h3>
                <p className="text-xs text-[#6B7280]">
                  {selectedAnimal.id} · {selectedAnimal.species} ({selectedAnimal.enclosureId})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmitObservation(e)} className="space-y-3">
              <textarea
                rows={3}
                required
                maxLength={600}
                value={concernText}
                onChange={(e) => setConcernText(e.target.value)}
                placeholder="Describe reduced appetite, lethargy, skin/scale injury, abnormal shedding, or behavior changes..."
                className="w-full rounded-xl border border-[#E5ECE6] bg-[#FAFBF9] px-3.5 py-2.5 text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:bg-white"
              />

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#6B7280]">Priority:</span>
                {(['Normal', 'Medium', 'High'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setPriority(lvl)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                      priority === lvl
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

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReportModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E5ECE6] text-xs font-bold text-[#374151] hover:bg-[#F7F9F7]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || concernText.trim().length < 4}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 text-white text-xs font-bold"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Submitting...' : 'Submit Report'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
