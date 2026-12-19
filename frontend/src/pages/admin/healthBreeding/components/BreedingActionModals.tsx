import { useMemo, useState } from 'react'
import {
  AlertCircle,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Egg,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react'
import type {
  BreedingCycleRecord,
  BreedingCycleStage,
  BreedingPairRecord,
  ReadinessCriterion,
  ReadinessCriterionKey,
  ReadinessCriterionState,
  SelectableScheduleAnimal,
} from '../../../../types/healthBreeding'
import {
  assessPairReadiness,
  completeBreedingCycle,
  createBreedingPair,
  startBreedingCycle,
  updateBreedingCycle,
} from '../../../../services/healthBreedingService'
import {
  addDaysISO,
  evaluateReadinessLocal,
  formatBreedingDate,
  getReadinessBadgeClass,
  getTodayISO,
} from './breedingBadges'

// ---------------- 1. CREATE BREEDING PAIR MODAL ----------------
export function CreatePairModal({
  selectableAnimals,
  speciesOptions,
  onClose,
  onCreated,
}: {
  selectableAnimals: SelectableScheduleAnimal[]
  speciesOptions: string[]
  onClose: () => void
  onCreated: (pair: BreedingPairRecord) => Promise<void>
}) {
  const [species, setSpecies] = useState(speciesOptions[0] ?? 'Green Iguana')

  const verifiedMales = useMemo(
    () => selectableAnimals.filter((a) => a.species === species && a.sex === 'Male'),
    [selectableAnimals, species],
  )
  const verifiedFemales = useMemo(
    () => selectableAnimals.filter((a) => a.species === species && a.sex === 'Female'),
    [selectableAnimals, species],
  )

  const [maleId, setMaleId] = useState(() => verifiedMales[0]?.id ?? '')
  const [femaleId, setFemaleId] = useState(() => verifiedFemales[0]?.id ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSpeciesChange = (nextSpecies: string) => {
    setSpecies(nextSpecies)
    const nextMales = selectableAnimals.filter(
      (a) => a.species === nextSpecies && a.sex === 'Male',
    )
    const nextFemales = selectableAnimals.filter(
      (a) => a.species === nextSpecies && a.sex === 'Female',
    )
    setMaleId(nextMales[0]?.id ?? '')
    setFemaleId(nextFemales[0]?.id ?? '')
    setError(null)
  }

  const selectedMale = verifiedMales.find((a) => a.id === maleId)
  const selectedFemale = verifiedFemales.find((a) => a.id === femaleId)
  const missingSexCandidate = verifiedMales.length === 0 || verifiedFemales.length === 0

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!species || !maleId || !femaleId) {
      setError('Select a verified Male and Female animal of the same species.')
      return
    }
    if (maleId === femaleId) {
      setError('Male and female cannot be the same animal.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const res = await createBreedingPair({ species, maleId, femaleId })
      await onCreated(res.pair)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create breeding pair.')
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
        aria-labelledby="create-pair-modal-title"
        className="relative z-10 w-full max-w-lg bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="create-pair-modal-title"
                className="font-sora text-base font-extrabold text-stone-900"
              >
                Create Breeding Pair
              </h2>
              <p className="text-[11px] text-stone-500">
                Select compatible same-species animals with verified Male and Female sex.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Create Breeding Pair modal"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-7 space-y-3">
              <div>
                <label className="block text-xs font-bold text-stone-800 mb-1">
                  Species <span className="text-rose-500">*</span>
                </label>
                <select
                  value={species}
                  onChange={(e) => handleSpeciesChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                >
                  {speciesOptions.map((sp) => (
                    <option key={sp} value={sp}>
                      {sp}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-800 mb-1">
                  Male Animal <span className="text-rose-500">*</span>
                </label>
                <select
                  value={maleId}
                  onChange={(e) => setMaleId(e.target.value)}
                  disabled={verifiedMales.length === 0}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#15803D] disabled:bg-stone-100"
                >
                  {verifiedMales.length === 0 ? (
                    <option value="">No verified Male for {species}</option>
                  ) : (
                    verifiedMales.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.id} · {a.name} ({a.healthStatus})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-800 mb-1">
                  Female Animal <span className="text-rose-500">*</span>
                </label>
                <select
                  value={femaleId}
                  onChange={(e) => setFemaleId(e.target.value)}
                  disabled={verifiedFemales.length === 0}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#15803D] disabled:bg-stone-100"
                >
                  {verifiedFemales.length === 0 ? (
                    <option value="">No verified Female for {species}</option>
                  ) : (
                    verifiedFemales.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.id} · {a.name} ({a.healthStatus})
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <div className="sm:col-span-5 rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] p-3.5 text-center space-y-2.5">
              <span className="block text-xs font-bold text-stone-800">Pair Preview</span>
              <div className="flex items-center justify-center gap-2.5">
                <div className="space-y-1">
                  <img
                    src={
                      selectedMale?.image ||
                      '/images/animals/animal_green_iguana_1797384518731.jpg'
                    }
                    alt={selectedMale?.id || 'Male preview'}
                    className="w-14 h-12 rounded-xl object-cover border border-stone-200 bg-stone-100 mx-auto"
                  />
                  <span className="block text-xs font-extrabold text-[#15803D]">♂</span>
                  <span className="block text-[11px] font-bold text-stone-800">
                    {maleId || '—'}
                  </span>
                </div>
                <span className="text-sm font-extrabold text-stone-500 -mt-5">×</span>
                <div className="space-y-1">
                  <img
                    src={
                      selectedFemale?.image ||
                      '/images/animals/animal_green_iguana_1797384518731.jpg'
                    }
                    alt={selectedFemale?.id || 'Female preview'}
                    className="w-14 h-12 rounded-xl object-cover border border-stone-200 bg-stone-100 mx-auto"
                  />
                  <span className="block text-xs font-extrabold text-rose-500">♀</span>
                  <span className="block text-[11px] font-bold text-stone-800">
                    {femaleId || '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {missingSexCandidate && (
            <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              {species} needs at least one verified Male and one verified Female animal in the
              registry before creating a pair.
            </p>
          )}

          {error && (
            <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <div className="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || missingSexCandidate}
              className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-55 text-white text-xs font-semibold"
            >
              {submitting ? 'Saving...' : 'Save Pair'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ---------------- 2. CHECK READINESS MODAL ----------------
export function CheckReadinessModal({
  pairs,
  initialPairId,
  onClose,
  onSaved,
}: {
  pairs: BreedingPairRecord[]
  initialPairId?: string
  onClose: () => void
  onSaved: (pair: BreedingPairRecord) => Promise<void>
}) {
  const [selectedPairId, setSelectedPairId] = useState(
    () => pairs.find((p) => p.id === initialPairId)?.id ?? pairs[0]?.id ?? '',
  )
  const pair = pairs.find((p) => p.id === selectedPairId) ?? pairs[0] ?? null
  const [criteria, setCriteria] = useState<ReadinessCriterion[]>(
    () => pair?.readinessCriteria ?? [],
  )
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handlePairChange = (nextPairId: string) => {
    setSelectedPairId(nextPairId)
    const nextPair = pairs.find((p) => p.id === nextPairId)
    setCriteria(nextPair?.readinessCriteria ?? [])
    setError(null)
  }

  const handleStateChange = (key: ReadinessCriterionKey, state: ReadinessCriterionState) => {
    setCriteria((prev) => prev.map((c) => (c.key === key ? { ...c, state } : c)))
  }

  const derivedResult = useMemo(() => evaluateReadinessLocal(criteria), [criteria])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pair) return
    setSubmitting(true)
    setError(null)
    try {
      const res = await assessPairReadiness(pair.id, {
        criteria: criteria.map((c) => ({ key: c.key, state: c.state, detail: c.detail })),
      })
      await onSaved(res.pair)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save readiness assessment.')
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
        aria-labelledby="assess-readiness-title"
        className="relative z-10 w-full max-w-lg max-h-[90vh] flex flex-col bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-stone-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <ClipboardCheck className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="assess-readiness-title"
                className="font-sora text-base font-extrabold text-stone-900"
              >
                Assess Readiness
              </h2>
              <p className="text-[11px] text-stone-500">
                Evaluate all 9 biological, clinical, and lineage criteria before starting a cycle.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Assess Readiness modal"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-5 space-y-3.5 overflow-y-auto">
            <div>
              <label className="block text-xs font-bold text-stone-800 mb-1">Breeding Pair</label>
              <select
                value={pair?.id ?? ''}
                onChange={(e) => handlePairChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs sm:text-sm font-semibold text-stone-900 focus:outline-none focus:border-[#15803D]"
              >
                {pairs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.pairCode} ({p.maleId} × {p.femaleId}) · {p.species}
                  </option>
                ))}
              </select>
            </div>

            <div className="divide-y divide-stone-100 rounded-xl border border-stone-200/80 overflow-hidden">
              {criteria.map((criterion) => {
                const dotClass =
                  criterion.state === 'Verified'
                    ? 'bg-[#15803D]'
                    : criterion.state === 'Pending'
                      ? 'bg-amber-400'
                      : criterion.state === 'Failed'
                        ? 'bg-rose-500'
                        : 'bg-stone-400'
                return (
                  <div
                    key={criterion.key}
                    className="px-3 py-2 bg-white flex items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 mt-1 ${dotClass}`} />
                      <div className="min-w-0">
                        <span className="block text-xs font-bold text-stone-900">
                          {criterion.label}
                        </span>
                        <span className="block text-[11px] text-stone-500 truncate">
                          {criterion.detail}
                        </span>
                      </div>
                    </div>

                    <select
                      aria-label={`${criterion.label} status`}
                      value={criterion.state}
                      onChange={(e) =>
                        handleStateChange(
                          criterion.key,
                          e.target.value as ReadinessCriterionState,
                        )
                      }
                      className={`px-2 py-1 rounded-lg border text-xs font-bold shrink-0 focus:outline-none ${
                        criterion.state === 'Verified'
                          ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#15803D]'
                          : criterion.state === 'Pending'
                            ? 'bg-amber-50 border-amber-200 text-amber-800'
                            : criterion.state === 'Failed'
                              ? 'bg-rose-50 border-rose-200 text-rose-700'
                              : 'bg-stone-100 border-stone-200 text-stone-600'
                      }`}
                    >
                      <option value="Verified">Verified</option>
                      <option value="Pending">Pending</option>
                      <option value="Failed">Failed</option>
                      <option value="Unknown">Unknown</option>
                    </select>
                  </div>
                )
              })}
            </div>

            <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] px-3.5 py-2.5 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-stone-800">Derived Readiness Result</span>
              <span
                className={`px-3 py-0.5 rounded-full text-xs font-bold ${getReadinessBadgeClass(derivedResult)}`}
              >
                {derivedResult}
              </span>
            </div>

            {error && (
              <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {error}
              </p>
            )}
          </div>

          <div className="px-5 py-3.5 border-t border-stone-100 bg-stone-50/50 flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !pair}
              className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold"
            >
              {submitting ? 'Saving...' : 'Save Readiness'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ---------------- 3. START BREEDING CYCLE MODAL ----------------
export function StartCycleModal({
  pairs,
  initialPairId,
  onClose,
  onOpenCheckReadiness,
  onStarted,
}: {
  pairs: BreedingPairRecord[]
  initialPairId?: string
  onClose: () => void
  onOpenCheckReadiness: (pairId: string) => void
  onStarted: (cycle: BreedingCycleRecord) => Promise<void>
}) {
  const [todayIso] = useState(() => getTodayISO())
  const eligibleFirst =
    pairs.find(
      (p) =>
        p.id === initialPairId ||
        (p.readiness !== 'Not Ready' &&
          p.readiness !== 'Insufficient Data' &&
          p.status !== 'Completed'),
    ) ?? pairs[0]

  const [selectedPairId, setSelectedPairId] = useState(eligibleFirst?.id ?? '')
  const pair = pairs.find((p) => p.id === selectedPairId) ?? pairs[0] ?? null

  const [cycleName, setCycleName] = useState(() =>
    pair ? `${pair.maleId.split('-')[0]} Breeding – Dec 2026` : 'Breeding Cycle',
  )
  const [breedingDate, setBreedingDate] = useState(todayIso)
  const [observations, setObservations] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handlePairChange = (nextPairId: string) => {
    setSelectedPairId(nextPairId)
    const nextPair = pairs.find((p) => p.id === nextPairId)
    if (nextPair) {
      setCycleName(`${nextPair.maleId.split('-')[0]} Breeding – Dec 2026`)
    }
    setError(null)
  }

  const pairBlocked =
    !pair || pair.readiness === 'Not Ready' || pair.readiness === 'Insufficient Data'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pair) return
    if (pairBlocked) {
      setError(`Complete Check Readiness first (${pair.readiness}).`)
      return
    }
    if (!cycleName.trim() || !breedingDate) {
      setError('Cycle Name and actual Breeding Date are required.')
      return
    }
    if (breedingDate > todayIso) {
      setError('Actual Breeding Date cannot be in the future.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      const res = await startBreedingCycle({
        pairId: pair.id,
        cycleName: cycleName.trim(),
        breedingDate,
        observations: observations.trim(),
      })
      await onStarted(res.cycle)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start breeding cycle.')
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
        aria-labelledby="start-cycle-modal-title"
        className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <ClipboardList className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="start-cycle-modal-title"
                className="font-sora text-base font-extrabold text-stone-900"
              >
                Start Breeding Cycle
              </h2>
              <p className="text-[11px] text-stone-500">
                Record the actual breeding date only after pairing occurs.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Start Breeding Cycle modal"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">Pair</label>
            <select
              value={pair?.id ?? ''}
              onChange={(e) => handlePairChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs sm:text-sm font-semibold text-stone-900 focus:outline-none focus:border-[#15803D]"
            >
              {pairs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.pairCode} ({p.maleId} × {p.femaleId}) · {p.readiness}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">
              Cycle Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={cycleName}
              onChange={(e) => setCycleName(e.target.value)}
              placeholder="e.g., IGU Breeding – Dec 2026"
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">
              Actual Breeding Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              max={todayIso}
              value={breedingDate}
              onChange={(e) => setBreedingDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-800 mb-1">
              Observations (Optional)
            </label>
            <textarea
              rows={2}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Observed courtship or pairing notes..."
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
            />
          </div>

          {pairBlocked && pair && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-center justify-between gap-2 text-xs text-amber-900">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  Readiness is <strong>{pair.readiness}</strong>. Assess readiness before starting.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onOpenCheckReadiness(pair.id)
                }}
                className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 font-bold text-amber-800 hover:bg-amber-100 shrink-0"
              >
                Assess
              </button>
            </div>
          )}

          {error && (
            <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <div className="pt-2 border-t border-stone-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !pair || pairBlocked}
              className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-55 text-white text-xs font-semibold"
            >
              {submitting ? 'Starting...' : 'Start Cycle'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ---------------- 4. RECORD PROGRESS MODAL (ONE STEP-BY-STEP FORM) ----------------
const CYCLE_STEPS: BreedingCycleStage[] = ['Breeding', 'Eggs', 'Incubation', 'Hatch']

export function RecordProgressModal({
  cycles,
  initialCycleId,
  initialStep,
  onClose,
  onSaved,
  onOpenRegisterHatchlings,
}: {
  cycles: BreedingCycleRecord[]
  initialCycleId?: string
  initialStep?: BreedingCycleStage
  onClose: () => void
  onSaved: (cycle: BreedingCycleRecord) => Promise<void>
  onOpenRegisterHatchlings: (cycle: BreedingCycleRecord) => void
}) {
  const [todayIso] = useState(() => getTodayISO())
  const activeOnly = useMemo(
    () => cycles.filter((c) => c.lifecycleStatus === 'Active'),
    [cycles],
  )
  const selectableCycles = activeOnly.length > 0 ? activeOnly : cycles

  const [selectedCycleId, setSelectedCycleId] = useState(
    () =>
      selectableCycles.find((c) => c.id === initialCycleId)?.id ??
      selectableCycles[0]?.id ??
      '',
  )
  const cycle =
    selectableCycles.find((c) => c.id === selectedCycleId) ?? selectableCycles[0] ?? null

  const [step, setStep] = useState<BreedingCycleStage>(
    () => initialStep ?? cycle?.stage ?? 'Breeding',
  )
  const [breedingDate, setBreedingDate] = useState(() => cycle?.breedingDate || todayIso)
  const [breedingObservations, setBreedingObservations] = useState(
    () => cycle?.breedingObservations || '',
  )
  const [eggsLaid, setEggsLaid] = useState(() =>
    cycle?.eggsLaid !== null && cycle?.eggsLaid !== undefined ? String(cycle.eggsLaid) : '',
  )
  const [fertileEggs, setFertileEggs] = useState(() =>
    cycle?.fertileEggs !== null && cycle?.fertileEggs !== undefined
      ? String(cycle.fertileEggs)
      : '',
  )
  const [slugs, setSlugs] = useState(() =>
    cycle?.slugs !== null && cycle?.slugs !== undefined ? String(cycle.slugs) : '',
  )
  const [incStart, setIncStart] = useState(() => cycle?.incubationStartDate || todayIso)
  const [incDays, setIncDays] = useState(() =>
    cycle?.incubationPeriodDays !== null && cycle?.incubationPeriodDays !== undefined
      ? String(cycle.incubationPeriodDays)
      : '56',
  )
  const [incNotes, setIncNotes] = useState(() => cycle?.incubationNotes || '')
  const [totalEggs, setTotalEggs] = useState(() =>
    cycle?.totalEggs !== null && cycle?.totalEggs !== undefined
      ? String(cycle.totalEggs)
      : cycle?.eggsLaid !== null && cycle?.eggsLaid !== undefined
        ? String(cycle.eggsLaid)
        : '',
  )
  const [hatchedCount, setHatchedCount] = useState(() =>
    cycle?.hatchedCount !== null && cycle?.hatchedCount !== undefined
      ? String(cycle.hatchedCount)
      : '',
  )
  const [notHatchedCount, setNotHatchedCount] = useState(() =>
    cycle?.notHatchedCount !== null && cycle?.notHatchedCount !== undefined
      ? String(cycle.notHatchedCount)
      : '',
  )
  const [actualHatchDate, setActualHatchDate] = useState(
    () => cycle?.actualHatchDate || todayIso,
  )

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleCycleChange = (nextId: string) => {
    setSelectedCycleId(nextId)
    const next = selectableCycles.find((c) => c.id === nextId)
    if (!next) return
    setStep(next.stage)
    setBreedingDate(next.breedingDate || todayIso)
    setBreedingObservations(next.breedingObservations || '')
    setEggsLaid(next.eggsLaid !== null ? String(next.eggsLaid) : '')
    setFertileEggs(next.fertileEggs !== null ? String(next.fertileEggs) : '')
    setSlugs(next.slugs !== null ? String(next.slugs) : '')
    setIncStart(next.incubationStartDate || todayIso)
    setIncDays(next.incubationPeriodDays !== null ? String(next.incubationPeriodDays) : '56')
    setIncNotes(next.incubationNotes || '')
    setTotalEggs(
      next.totalEggs !== null
        ? String(next.totalEggs)
        : next.eggsLaid !== null
          ? String(next.eggsLaid)
          : '',
    )
    setHatchedCount(next.hatchedCount !== null ? String(next.hatchedCount) : '')
    setNotHatchedCount(next.notHatchedCount !== null ? String(next.notHatchedCount) : '')
    setActualHatchDate(next.actualHatchDate || todayIso)
    setError(null)
  }

  const handleHatchedChange = (val: string) => {
    setHatchedCount(val)
    const t = Number(totalEggs)
    const h = Number(val)
    if (Number.isFinite(t) && t > 0 && Number.isFinite(h) && h >= 0 && h <= t) {
      setNotHatchedCount(String(t - h))
    }
  }

  const liveHatchRate = useMemo(() => {
    const t = Number(totalEggs)
    const h = Number(hatchedCount)
    if (!Number.isFinite(t) || t <= 0 || !Number.isFinite(h) || h < 0 || h > t) return null
    return ((h / t) * 100).toFixed(1)
  }, [totalEggs, hatchedCount])

  const stepIndex = CYCLE_STEPS.indexOf(step)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!cycle) return
    const tEggs = totalEggs.trim() ? Number(totalEggs) : null
    const hatched = hatchedCount.trim() ? Number(hatchedCount) : null
    const notHatched = notHatchedCount.trim() ? Number(notHatchedCount) : null

    if (tEggs !== null && hatched !== null && hatched > tEggs) {
      setError('Hatched count cannot exceed Total Eggs.')
      return
    }
    if (breedingDate > todayIso || incStart > todayIso || (hatched !== null && actualHatchDate > todayIso)) {
      setError('Recorded dates cannot be in the future.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      const period = incDays.trim() ? Number(incDays) : null
      const expectedHatch = incStart && period ? addDaysISO(incStart, period) : undefined
      const res = await updateBreedingCycle(cycle.id, {
        stage: step,
        breedingDate,
        breedingObservations,
        eggsLaid: eggsLaid.trim() ? Number(eggsLaid) : tEggs,
        fertileEggs: fertileEggs.trim() ? Number(fertileEggs) : null,
        slugs: slugs.trim() ? Number(slugs) : null,
        incubationStartDate: incStart || null,
        incubationPeriodDays: period,
        expectedHatchDate: expectedHatch,
        incubationNotes: incNotes,
        totalEggs: tEggs,
        hatchedCount: hatched,
        notHatchedCount: notHatched,
        infertileSlugs: slugs.trim() ? Number(slugs) : null,
        actualHatchDate: hatched !== null ? actualHatchDate : null,
      })
      await onSaved(res.cycle)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save breeding progress.')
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
        aria-labelledby="record-progress-title"
        className="relative z-10 w-full max-w-xl max-h-[90vh] flex flex-col bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-stone-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="record-progress-title"
                className="font-sora text-base font-extrabold text-stone-900"
              >
                Update Breeding Cycle
              </h2>
              <p className="text-[11px] text-stone-500">
                Record breeding, eggs/litter, incubation, and hatch results in one step-by-step form.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Update Breeding Cycle modal"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-5 space-y-4 overflow-y-auto">
            {selectableCycles.length === 0 ? (
              <p className="text-xs text-stone-600 text-center py-6">
                No active breeding cycles available. Start a breeding cycle first.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <select
                    aria-label="Select breeding cycle"
                    value={cycle?.id ?? ''}
                    onChange={(e) => handleCycleChange(e.target.value)}
                    className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs sm:text-sm font-bold text-stone-900 focus:outline-none focus:border-[#15803D]"
                  >
                    {selectableCycles.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id} · {c.pairCode} ({c.species})
                      </option>
                    ))}
                  </select>

                  {cycle && (cycle.hatchedCount ?? 0) > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose()
                        onOpenRegisterHatchlings(cycle)
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] text-xs font-bold hover:bg-[#DCFCE7]"
                    >
                      <Egg className="w-3.5 h-3.5" />
                      <span>
                        Register Hatchlings ({cycle.registeredHatchlingIds.length}/
                        {cycle.hatchedCount})
                      </span>
                    </button>
                  )}
                </div>

                {/* 4-Step Stepper */}
                <div className="flex items-center justify-between gap-1 px-2 py-2.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0]">
                  {CYCLE_STEPS.map((stageName, idx) => {
                    const isCompleted = idx < stepIndex
                    const isCurrent = idx === stepIndex
                    return (
                      <div key={stageName} className="flex items-center flex-1 last:flex-none">
                        <button
                          type="button"
                          onClick={() => setStep(stageName)}
                          className="flex flex-col items-center gap-1"
                        >
                          <span
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border transition-all ${
                              isCompleted || isCurrent
                                ? 'bg-[#15803D] border-[#15803D] text-white'
                                : 'bg-white border-stone-300 text-stone-500'
                            } ${isCurrent ? 'ring-4 ring-[#15803D]/20' : ''}`}
                          >
                            {isCompleted || isCurrent ? (
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            ) : (
                              idx + 1
                            )}
                          </span>
                          <span
                            className={`text-[11px] font-bold ${
                              isCurrent ? 'text-[#15803D]' : 'text-stone-600'
                            }`}
                          >
                            {stageName}
                          </span>
                        </button>
                        {idx < CYCLE_STEPS.length - 1 && (
                          <div
                            className={`flex-1 h-0.5 mx-2 -mt-4 ${
                              idx < stepIndex ? 'bg-[#15803D]' : 'bg-stone-200'
                            }`}
                          />
                        )}
                      </div>
                    )
                  })}
                </div>

                {step === 'Breeding' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-stone-800 mb-1">
                        Actual Breeding Date <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="date"
                        max={todayIso}
                        value={breedingDate}
                        onChange={(e) => setBreedingDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-stone-800 mb-1">
                        Breeding Observations
                      </label>
                      <textarea
                        rows={3}
                        value={breedingObservations}
                        onChange={(e) => setBreedingObservations(e.target.value)}
                        placeholder="Courtship behavior, copulation notes..."
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                      />
                    </div>
                  </div>
                )}

                {step === 'Eggs' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-stone-800 mb-1">
                        Eggs Laid / Litter
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={eggsLaid}
                        onChange={(e) => {
                          setEggsLaid(e.target.value)
                          if (!totalEggs) setTotalEggs(e.target.value)
                        }}
                        placeholder="12"
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-stone-800 mb-1">
                        Fertile Eggs
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={fertileEggs}
                        onChange={(e) => setFertileEggs(e.target.value)}
                        placeholder="10"
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-stone-800 mb-1">Slugs</label>
                      <input
                        type="number"
                        min="0"
                        value={slugs}
                        onChange={(e) => setSlugs(e.target.value)}
                        placeholder="2"
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                      />
                    </div>
                  </div>
                )}

                {step === 'Incubation' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1">
                          Incubation Start <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="date"
                          max={todayIso}
                          value={incStart}
                          onChange={(e) => setIncStart(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1">
                          Incubation Period (Days) <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={incDays}
                          onChange={(e) => setIncDays(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-stone-800 mb-1">
                        Incubation Notes (Optional)
                      </label>
                      <input
                        type="text"
                        value={incNotes}
                        onChange={(e) => setIncNotes(e.target.value)}
                        placeholder="e.g., temperature 29.5°C, humidity 75%"
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                      />
                    </div>
                  </div>
                )}

                {step === 'Hatch' && (
                  <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1">
                          Total Eggs <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={totalEggs}
                          onChange={(e) => setTotalEggs(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm font-bold focus:outline-none focus:border-[#15803D]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1">
                          Hatched <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={hatchedCount}
                          onChange={(e) => handleHatchedChange(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm font-bold focus:outline-none focus:border-[#15803D]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1">
                          Not Hatched <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={notHatchedCount}
                          onChange={(e) => setNotHatchedCount(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm font-bold focus:outline-none focus:border-[#15803D]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1">
                          Actual Hatch Date <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="date"
                          max={todayIso}
                          value={actualHatchDate}
                          onChange={(e) => setActualHatchDate(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                        />
                      </div>

                      <div className="rounded-xl bg-white border border-[#BBF7D0] px-3 py-2 flex items-center justify-between">
                        <span className="text-xs font-bold text-stone-700">Hatch Rate</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-xs font-extrabold tabular-nums">
                          {liveHatchRate !== null ? `${liveHatchRate}%` : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {error && (
                  <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                    {error}
                  </p>
                )}
              </>
            )}
          </div>

          <div className="px-5 py-3.5 border-t border-stone-100 bg-stone-50/50 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              {stepIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setStep(CYCLE_STEPS[stepIndex - 1])}
                  className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Back
                </button>
              )}
              {stepIndex < CYCLE_STEPS.length - 1 && (
                <button
                  type="button"
                  onClick={() => setStep(CYCLE_STEPS[stepIndex + 1])}
                  className="px-3.5 py-2 rounded-xl bg-[#DCFCE7] text-[#15803D] text-xs font-bold hover:bg-[#BBF7D0]"
                >
                  Next Step
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !cycle}
                className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold"
              >
                {submitting ? 'Saving...' : 'Save Progress'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

// ---------------- 5. COMPLETE CYCLE MODAL ----------------
export function CompleteCycleModal({
  cycles,
  initialCycleId,
  onClose,
  onRecordResultsFirst,
  onCompleted,
}: {
  cycles: BreedingCycleRecord[]
  initialCycleId?: string
  onClose: () => void
  onRecordResultsFirst: (cycleId: string) => void
  onCompleted: (cycle: BreedingCycleRecord) => Promise<void>
}) {
  const activeCycles = useMemo(
    () => cycles.filter((c) => c.lifecycleStatus === 'Active'),
    [cycles],
  )
  const [selectedCycleId, setSelectedCycleId] = useState(
    () => activeCycles.find((c) => c.id === initialCycleId)?.id ?? activeCycles[0]?.id ?? '',
  )
  const cycle = activeCycles.find((c) => c.id === selectedCycleId) ?? activeCycles[0] ?? null
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const missingActualResults =
    !cycle ||
    cycle.totalEggs === null ||
    cycle.hatchedCount === null ||
    !cycle.actualHatchDate

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!cycle || missingActualResults) return
    setSubmitting(true)
    setError(null)
    try {
      const res = await completeBreedingCycle(cycle.id)
      await onCompleted(res.cycle)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete cycle.')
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
        aria-labelledby="complete-cycle-modal-title"
        className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <BookOpenCheck className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="complete-cycle-modal-title"
                className="font-sora text-base font-extrabold text-stone-900"
              >
                Complete Cycle
              </h2>
              <p className="text-[11px] text-stone-500">
                Review actual hatch outcomes before finalizing this breeding cycle.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Complete Cycle modal"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-5 space-y-4">
          {activeCycles.length === 0 ? (
            <p className="text-xs text-stone-600 text-center py-4">
              No active breeding cycles available to complete.
            </p>
          ) : (
            <>
              <div>
                <label className="block text-xs font-bold text-stone-800 mb-1">
                  Active Cycle
                </label>
                <select
                  value={cycle?.id ?? ''}
                  onChange={(e) => {
                    setSelectedCycleId(e.target.value)
                    setError(null)
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs sm:text-sm font-semibold text-stone-900 focus:outline-none focus:border-[#15803D]"
                >
                  {activeCycles.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id} · {c.pairCode} ({c.species})
                    </option>
                  ))}
                </select>
              </div>

              {cycle && (
                <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-stone-600 font-semibold">Pair</span>
                    <span className="font-bold text-stone-900">
                      {cycle.pairCode} ({cycle.maleId} × {cycle.femaleId})
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-600 font-semibold">Total Eggs / Litter</span>
                    <span className="font-bold text-stone-900 tabular-nums">
                      {cycle.totalEggs ?? '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-600 font-semibold">Hatched</span>
                    <span className="font-bold text-[#15803D] tabular-nums">
                      {cycle.hatchedCount ?? '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-600 font-semibold">Not Hatched</span>
                    <span className="font-bold text-stone-900 tabular-nums">
                      {cycle.notHatchedCount ?? '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-600 font-semibold">Hatch Rate</span>
                    <span className="font-bold text-stone-900 tabular-nums">
                      {cycle.hatchRatePercent !== null ? `${cycle.hatchRatePercent}%` : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-600 font-semibold">Actual Hatch Date</span>
                    <span className="font-bold text-stone-900 tabular-nums">
                      {formatBreedingDate(cycle.actualHatchDate)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-600 font-semibold">Outcome</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold">
                      {missingActualResults ? 'Awaiting Results' : 'Completed'}
                    </span>
                  </div>
                </div>
              )}

              {missingActualResults && cycle && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-center justify-between gap-2 text-xs text-amber-900">
                  <span>
                    Record Total Eggs, Hatched count, and Actual Hatch Date before completing.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose()
                      onRecordResultsFirst(cycle.id)
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 font-bold text-amber-800 hover:bg-amber-100 shrink-0"
                  >
                    Record Progress
                  </button>
                </div>
              )}

              {error && (
                <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}
            </>
          )}

          <div className="pt-2 border-t border-stone-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !cycle || missingActualResults}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-55 text-white text-xs font-semibold"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{submitting ? 'Completing...' : 'Complete Cycle'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
