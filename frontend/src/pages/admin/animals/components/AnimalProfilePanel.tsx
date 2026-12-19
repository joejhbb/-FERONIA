import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Archive,
  ArchiveRestore,
  Calendar,
  Camera,
  Check,
  Clock,
  Dna,
  Droplets,
  Edit3,
  ExternalLink,
  FileText,
  HeartPulse,
  Info,
  LayoutGrid,
  ListChecks,
  MapPin,
  Ruler,
  Scale,
  Stethoscope,
  Thermometer,
  X,
} from 'lucide-react'
import {
  fetchAdminAnimalById,
  fetchAnimalMedicalSummary,
  updateAdminAnimal,
  type AnimalMedicalSummary,
} from '../../../../services/animalService'
import type {
  AdminAnimalRecord,
  AnimalMeasurementEntry,
  AnimalMovementRecord,
  SpeciesRecord,
} from '../../../../types/animal'
import type { EnrichedEnclosure } from '../../../../types/enclosure'

type ProfileTab = 'overview' | 'species-care' | 'medical' | 'documents'
type HistoryModalKind = 'assignment' | 'weight' | 'length' | null

interface AnimalProfilePanelProps {
  animal: AdminAnimalRecord | null
  speciesList: SpeciesRecord[]
  enclosures: EnrichedEnclosure[]
  onAnimalUpdated: (updated: AdminAnimalRecord) => Promise<void> | void
  onSelectAnimalId?: (animalId: string) => void
}

function shortenFacility(name: string | null): string {
  if (!name) return ''
  if (name.startsWith('Main Facility')) return 'Main Facility'
  if (name.startsWith('Additional Residential Property')) return 'Additional Property'
  return name
}

function formatDisplayDate(raw?: string | null): string {
  if (!raw) return '—'
  const parsed = new Date(raw.includes('T') ? raw : `${raw}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return raw
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function parseEnvironmentalMetrics(raw?: string): { temp: string; humidity: string } {
  if (!raw) return { temp: '—', humidity: '—' }
  const tempMatch = raw.match(/(\d+\s*[-–]\s*\d+\s*°?\s*C)/i)
  const humidityMatch = raw.match(/(\d+\s*[-–]\s*\d+\s*%\s*(?:RH)?)/i)
  return {
    temp: tempMatch ? tempMatch[1] : raw,
    humidity: humidityMatch ? humidityMatch[1] : 'Ambient / Standard',
  }
}

export default function AnimalProfilePanel({
  animal,
  speciesList,
  enclosures,
  onAnimalUpdated,
  onSelectAnimalId,
}: AnimalProfilePanelProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview')
  const [detailAnimal, setDetailAnimal] = useState<AdminAnimalRecord | null>(null)
  const [movements, setMovements] = useState<AnimalMovementRecord[]>([])
  const [medical, setMedical] = useState<AnimalMedicalSummary | null>(null)
  const [loadingMedical, setLoadingMedical] = useState(false)
  const [historyModal, setHistoryModal] = useState<HistoryModalKind>(null)

  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const [draftName, setDraftName] = useState('')
  const [draftMorph, setDraftMorph] = useState('Normal')
  const [draftSex, setDraftSex] = useState<'Male' | 'Female' | 'Unknown'>('Unknown')
  const [draftWeight, setDraftWeight] = useState('')
  const [draftLength, setDraftLength] = useState('')
  const [draftBirthDate, setDraftBirthDate] = useState('')
  const [draftAcquisitionDate, setDraftAcquisitionDate] = useState('')
  const [draftSource, setDraftSource] = useState('')
  const [draftNotes, setDraftNotes] = useState('')

  const photoInputRef = useRef<HTMLInputElement>(null)

  const syncDraft = useCallback((record: AdminAnimalRecord) => {
    setDraftName(record.name)
    setDraftMorph(record.morph)
    setDraftSex(record.sex)
    setDraftWeight(record.weightKg !== null ? String(record.weightKg) : '')
    setDraftLength(record.lengthCm !== null ? String(record.lengthCm) : '')
    setDraftBirthDate(record.birthDate)
    setDraftAcquisitionDate(record.acquisitionDate)
    setDraftSource(record.source)
    setDraftNotes(record.notes ?? '')
  }, [])

  const targetId = animal?.id ?? null

  useEffect(() => {
    if (!targetId) return
    let cancelled = false

    Promise.all([fetchAdminAnimalById(targetId), fetchAnimalMedicalSummary(targetId)])
      .then(([detail, med]) => {
        if (cancelled) return
        setDetailAnimal(detail.animal)
        setMovements(detail.movements)
        setMedical(med)
        syncDraft(detail.animal)
        setEditing(false)
        setSaveError(null)
        setLoadingMedical(false)
      })
      .catch(() => {
        if (cancelled) return
        setLoadingMedical(false)
      })

    return () => {
      cancelled = true
    }
  }, [targetId, syncDraft])

  if (!animal) {
    return (
      <section className="bg-white rounded-2xl border border-[#E5ECE6] shadow-xs p-6 text-center">
        <p className="font-sora text-sm font-bold text-stone-800">No animal selected</p>
        <p className="text-xs text-stone-500 mt-1">
          Select an animal from the list to inspect its profile, care details, and history.
        </p>
      </section>
    )
  }

  const current = detailAnimal && detailAnimal.id === animal.id ? detailAnimal : animal
  const displayName = current.name || current.species
  const speciesRecord = speciesList.find((s) => s.id === current.speciesId)
  const morphOptions = Array.from(
    new Set([...(speciesRecord?.defaultMorphs ?? ['Normal', 'Albino']), draftMorph || 'Normal']),
  )

  const assignedEnclosure = current.enclosureId
    ? enclosures.find((e) => e.id === current.enclosureId) ?? null
    : null
  const compatibleEnclosure =
    assignedEnclosure ??
    enclosures.find((e) =>
      e.compatibleSpecies.some(
        (sp) =>
          sp.toLowerCase() === current.species.toLowerCase() ||
          current.species.toLowerCase().includes(sp.toLowerCase()),
      ),
    ) ??
    null
  const envMetrics = parseEnvironmentalMetrics(compatibleEnclosure?.environmentalRequirements)

  const locationSummary =
    current.enclosureId && current.facilityName
      ? `${shortenFacility(current.facilityName)} / ${current.enclosureId}`
      : current.enclosureId ?? 'Unassigned'

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const reader = new FileReader()
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return
      try {
        setSaveError(null)
        const res = await updateAdminAnimal(current.id, { image: reader.result })
        setDetailAnimal(res.animal)
        await onAnimalUpdated(res.animal)
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : 'Unable to update photo.')
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSaveEdit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setSaveError(null)
    try {
      const res = await updateAdminAnimal(current.id, {
        name: draftName,
        morph: draftMorph,
        sex: draftSex,
        weightKg: draftWeight.trim() !== '' ? Number(draftWeight) : null,
        lengthCm: draftLength.trim() !== '' ? Number(draftLength) : null,
        birthDate: draftBirthDate,
        acquisitionDate: draftAcquisitionDate,
        source: draftSource,
        notes: draftNotes,
      })
      const refreshed = await fetchAdminAnimalById(current.id).catch(() => null)
      const nextRecord = refreshed?.animal ?? res.animal
      setDetailAnimal(nextRecord)
      if (refreshed) setMovements(refreshed.movements)
      syncDraft(nextRecord)
      setEditing(false)
      await onAnimalUpdated(nextRecord)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save changes.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleArchive = async () => {
    setSaving(true)
    setSaveError(null)
    try {
      const res = await updateAdminAnimal(current.id, { archived: !current.archived })
      setDetailAnimal(res.animal)
      await onAnimalUpdated(res.animal)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to update archive status.')
    } finally {
      setSaving(false)
    }
  }

  const healthToneClass =
    current.healthStatus === 'Healthy'
      ? 'bg-[#DCFCE7] text-[#15803D]'
      : current.healthStatus === 'Under Observation'
        ? 'bg-amber-100 text-amber-800'
        : 'bg-rose-100 text-rose-700'

  const weightEntries: AnimalMeasurementEntry[] =
    current.weightHistory && current.weightHistory.length > 0
      ? [...current.weightHistory].reverse()
      : current.weightKg !== null
        ? [
            {
              date: current.weightRecordedAt || current.acquisitionDate || 'Current',
              value: current.weightKg,
              recordedBy: 'Registry',
              note: 'Recorded weight',
            },
          ]
        : []

  const lengthEntries: AnimalMeasurementEntry[] =
    current.lengthHistory && current.lengthHistory.length > 0
      ? [...current.lengthHistory].reverse()
      : current.lengthCm !== null
        ? [
            {
              date: current.lengthRecordedAt || current.acquisitionDate || 'Current',
              value: current.lengthCm,
              recordedBy: 'Registry',
              note: 'Recorded length',
            },
          ]
        : []

  return (
    <section
      aria-label={`Profile for ${current.id}`}
      className="bg-white rounded-2xl border border-[#E5ECE6] shadow-xs p-4 sm:p-5 flex flex-col gap-4 h-full"
    >
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handlePhotoUpload}
      />

      {/* Breadcrumb */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 font-semibold text-[#1E3A8A]/80">
          <span>Animals</span>
          <span className="text-stone-400">&gt;</span>
          <span className="font-sora font-bold text-stone-900">{current.id}</span>
        </div>

        <Link
          to={`/admin/animals/${encodeURIComponent(current.id)}`}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D] hover:underline"
        >
          <span>Full Page</span>
          <ExternalLink className="w-3 h-3" />
        </Link>
      </div>

      {/* Hero Identity */}
      <div className="flex items-start gap-3.5">
        <div className="relative shrink-0">
          <img
            src={current.image}
            alt={current.species}
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border border-stone-200 bg-stone-100"
          />
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            title="Upload photo"
            aria-label="Update animal photo"
            className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-md bg-stone-900/80 hover:bg-stone-900 text-white border border-white/70 flex items-center justify-center shadow-xs transition-colors"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] font-sora text-[11px] font-extrabold">
              {current.id}
            </span>

            <button
              type="button"
              onClick={() => {
                if (editing) {
                  syncDraft(current)
                  setEditing(false)
                  setSaveError(null)
                } else {
                  syncDraft(current)
                  setEditing(true)
                }
              }}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-[#15803D]/35 bg-white hover:bg-[#F0FDF4] text-xs font-semibold text-[#15803D] transition-colors shrink-0"
            >
              {editing ? (
                <>
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </>
              ) : (
                <>
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </>
              )}
            </button>
          </div>

          <h2 className="font-sora text-lg sm:text-xl font-extrabold text-stone-900 leading-tight truncate mt-1">
            {displayName}
          </h2>
          <p className="text-xs text-[#1E3A8A]/85 truncate">
            {current.name ? (
              <>
                <span className="font-medium text-stone-600">{current.species}</span>
                <span className="mx-1 text-stone-400">·</span>
                <span className="italic">{current.scientificName}</span>
              </>
            ) : (
              <span className="italic">{current.scientificName}</span>
            )}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {current.assignmentStatus === 'Active' ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold">
                <Check className="w-3 h-3 stroke-[2.5]" />
                <span>Assigned</span>
              </span>
            ) : current.assignmentStatus === 'Archived' ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-600 text-[11px] font-bold">
                <Archive className="w-3 h-3" />
                <span>Archived</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[11px] font-bold">
                <Clock className="w-3 h-3" />
                <span>Unassigned</span>
              </span>
            )}

            {current.facilityId ? (
              <Link
                to={`/admin/facilities/${encodeURIComponent(current.facilityId)}?enclosure=${encodeURIComponent(current.enclosureId ?? '')}`}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-stone-100 hover:bg-emerald-50 text-stone-700 hover:text-[#15803D] text-[11px] font-semibold transition-colors max-w-full"
              >
                <MapPin className="w-3 h-3 shrink-0 text-stone-600" />
                <span className="truncate">{locationSummary}</span>
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-500 text-[11px] font-semibold">
                <MapPin className="w-3 h-3 shrink-0" />
                <span>Unassigned</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {saveError && (
        <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
          {saveError}
        </div>
      )}

      {editing ? (
        <form onSubmit={(e) => void handleSaveEdit(e)} className="space-y-3 pt-1 border-t border-stone-100">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Animal Name
              </label>
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Optional nickname"
                className="w-full px-3 py-1.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Morph
              </label>
              <select
                value={draftMorph}
                onChange={(e) => setDraftMorph(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs focus:outline-none focus:border-[#15803D]"
              >
                {morphOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Sex
              </label>
              <select
                value={draftSex}
                onChange={(e) => setDraftSex(e.target.value as 'Male' | 'Female' | 'Unknown')}
                className="w-full px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs focus:outline-none focus:border-[#15803D]"
              >
                <option value="Unknown">Unspecified (—)</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Birth / Hatch Date
              </label>
              <input
                type="date"
                value={draftBirthDate}
                onChange={(e) => setDraftBirthDate(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Weight (kg)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={draftWeight}
                onChange={(e) => setDraftWeight(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Length (cm)
              </label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={draftLength}
                onChange={(e) => setDraftLength(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Acquisition Date
              </label>
              <input
                type="date"
                value={draftAcquisitionDate}
                onChange={(e) => setDraftAcquisitionDate(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Source / Origin
              </label>
              <input
                type="text"
                value={draftSource}
                onChange={(e) => setDraftSource(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Notes
              </label>
              <textarea
                rows={2}
                value={draftNotes}
                onChange={(e) => setDraftNotes(e.target.value)}
                placeholder="Care notes, identifying markings, or intake observations..."
                className="w-full px-3 py-1.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#15803D]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleToggleArchive()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700"
            >
              {current.archived ? (
                <>
                  <ArchiveRestore className="w-3.5 h-3.5 text-[#15803D]" />
                  <span>Restore</span>
                </>
              ) : (
                <>
                  <Archive className="w-3.5 h-3.5 text-stone-500" />
                  <span>Archive</span>
                </>
              )}
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      ) : (
        <>
          {/* 4-Tab Bar */}
          <div
            role="tablist"
            aria-label="Animal profile sections"
            className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F4F7F4] border border-[#E5ECE6]"
          >
            {[
              { key: 'overview' as const, label: 'Overview', icon: LayoutGrid },
              { key: 'species-care' as const, label: 'Species Care', icon: ListChecks },
              { key: 'medical' as const, label: 'Medical', icon: Stethoscope },
              { key: 'documents' as const, label: 'Documents', icon: FileText },
            ].map(({ key, label, icon: Icon }) => {
              const active = activeTab === key
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveTab(key)
                    if (key === 'medical' && !medical) setLoadingMedical(true)
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[#15803D] text-white shadow-2xs'
                      : 'text-stone-700 hover:bg-white/80 hover:text-stone-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              )
            })}
          </div>

          {/* Tab Content */}
          {activeTab === 'overview' && (
            <div className="flex-1 flex flex-col gap-3">
              {/* Basic Info */}
              <div className="rounded-xl border border-[#E6ECE7] bg-white overflow-hidden">
                <div className="px-3.5 py-2.5 bg-[#FAFBF9] border-b border-[#EEF2EE] flex items-center gap-2">
                  <Info className="w-3.5 h-3.5 text-[#15803D]" />
                  <span className="text-xs font-bold text-stone-900">Basic Info</span>
                </div>
                <div className="grid grid-cols-3 divide-x divide-[#EEF2EE] py-3 px-2 text-xs">
                  <div className="px-2 flex items-center gap-1.5 min-w-0">
                    <span
                      className={`font-bold text-sm ${
                        current.sex === 'Male'
                          ? 'text-[#1D72E8]'
                          : current.sex === 'Female'
                            ? 'text-[#EC4899]'
                            : 'text-stone-400'
                      }`}
                    >
                      {current.sex === 'Male' ? '♂' : current.sex === 'Female' ? '♀' : '—'}
                    </span>
                    <span className="font-semibold text-stone-800 truncate">
                      {current.sex === 'Unknown' ? 'Unspecified' : current.sex}
                    </span>
                  </div>

                  <div className="px-2 flex items-center gap-1.5 min-w-0">
                    <Calendar className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                    <span className="font-semibold text-stone-800 truncate">
                      {formatDisplayDate(current.birthDate)}
                    </span>
                  </div>

                  <div className="px-2 flex items-center justify-center min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold truncate ${healthToneClass}`}
                    >
                      <HeartPulse className="w-3 h-3 shrink-0" />
                      <span className="truncate">{current.healthStatus}</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Assignment */}
              <div className="rounded-xl border border-[#E6ECE7] bg-white px-3.5 py-3 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-4 h-4 text-[#15803D] shrink-0" />
                  <span className="text-xs font-bold text-stone-900 shrink-0">Assignment</span>
                  <span className="h-4 w-px bg-stone-200 mx-0.5 shrink-0" />
                  <span className="text-xs font-medium text-stone-800 truncate">
                    {locationSummary}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setHistoryModal('assignment')}
                  title="View assignment history"
                  aria-label="View assignment history"
                  className="w-7 h-7 rounded-full bg-[#F0FDF4] border border-[#DCFCE7] text-[#15803D] hover:bg-[#DCFCE7] flex items-center justify-center shrink-0 transition-colors"
                >
                  <Clock className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Weight & Length */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#E6ECE7] bg-white p-3.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#EAF7EC] text-[#15803D] flex items-center justify-center shrink-0">
                      <Scale className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[11px] font-semibold text-stone-500 leading-tight">
                        Weight
                      </span>
                      <span className="font-sora text-sm sm:text-base font-extrabold text-stone-900 leading-tight block">
                        {current.weightKg !== null ? `${current.weightKg} kg` : '—'}
                      </span>
                      <span className="block text-[10px] font-medium text-[#1E3A8A]/75 truncate">
                        {formatDisplayDate(current.weightRecordedAt || current.acquisitionDate)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setHistoryModal('weight')}
                    title="View weight history"
                    aria-label="View weight history"
                    className="w-7 h-7 rounded-full bg-[#F0FDF4] border border-[#DCFCE7] text-[#15803D] hover:bg-[#DCFCE7] flex items-center justify-center shrink-0 transition-colors"
                  >
                    <Clock className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="rounded-xl border border-[#E6ECE7] bg-white p-3.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#EAF7EC] text-[#15803D] flex items-center justify-center shrink-0">
                      <Ruler className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[11px] font-semibold text-stone-500 leading-tight">
                        Length
                      </span>
                      <span className="font-sora text-sm sm:text-base font-extrabold text-stone-900 leading-tight block">
                        {current.lengthCm !== null ? `${current.lengthCm} cm` : '—'}
                      </span>
                      <span className="block text-[10px] font-medium text-[#1E3A8A]/75 truncate">
                        {formatDisplayDate(current.lengthRecordedAt || current.acquisitionDate)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setHistoryModal('length')}
                    title="View length history"
                    aria-label="View length history"
                    className="w-7 h-7 rounded-full bg-[#F0FDF4] border border-[#DCFCE7] text-[#15803D] hover:bg-[#DCFCE7] flex items-center justify-center shrink-0 transition-colors"
                  >
                    <Clock className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Notes (Read-only) */}
              <div className="flex-1 rounded-xl border border-[#E6ECE7] bg-white p-3.5 flex items-start gap-2.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#EAF7EC] text-[#15803D] text-xs font-bold shrink-0">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Notes</span>
                </div>
                <p className="text-xs text-stone-700 leading-relaxed pt-0.5">
                  {current.notes?.trim()
                    ? current.notes
                    : 'No intake or care notes recorded for this specimen.'}
                </p>
              </div>
            </div>
          )}

          {activeTab === 'species-care' && (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-[#E6ECE7] bg-white p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-900">Species &amp; Morph Profile</span>
                  {speciesRecord && (
                    <span className="px-2 py-0.5 rounded-full bg-[#F0FDF4] border border-[#DCFCE7] text-[10px] font-bold text-[#15803D]">
                      {speciesRecord.taxonGroup}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="p-2 rounded-lg bg-[#FAFBF9] border border-stone-100">
                    <span className="text-[10px] text-stone-500 block">Morph</span>
                    <span className="font-bold text-stone-900">{current.morph || 'Normal'}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#FAFBF9] border border-stone-100">
                    <span className="text-[10px] text-stone-500 block">Life Stage</span>
                    <span className="font-bold text-stone-900">{current.lifeStage}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#FAFBF9] border border-stone-100">
                    <span className="text-[10px] text-stone-500 block">Taxon Tags</span>
                    <span className="font-bold text-stone-900 truncate block">
                      {current.speciesTags.join(', ')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#E6ECE7] bg-white p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-900">
                    {assignedEnclosure ? 'Enclosure Environmental Targets' : 'Compatible Habitat Targets'}
                  </span>
                  {compatibleEnclosure && (
                    <span className="text-[11px] font-semibold text-[#15803D]">
                      {compatibleEnclosure.id} · {compatibleEnclosure.enclosureType}
                    </span>
                  )}
                </div>

                {compatibleEnclosure ? (
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-[#F0FDF4] border border-[#DCFCE7] flex items-center gap-2">
                      <Thermometer className="w-4 h-4 text-[#15803D] shrink-0" />
                      <div>
                        <span className="text-[10px] text-stone-500 block">Temperature Range</span>
                        <span className="font-bold text-stone-900">{envMetrics.temp}</span>
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#F0FDF4] border border-[#DCFCE7] flex items-center gap-2">
                      <Droplets className="w-4 h-4 text-[#15803D] shrink-0" />
                      <div>
                        <span className="text-[10px] text-stone-500 block">Humidity Range</span>
                        <span className="font-bold text-stone-900">{envMetrics.humidity}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-stone-500">
                    No enclosure environmental profile linked yet for this species.
                  </p>
                )}

                {assignedEnclosure && (
                  <p className="text-[11px] text-stone-500">
                    Last inspection: {formatDisplayDate(assignedEnclosure.lastInspectionDate)} ·
                    Next: {formatDisplayDate(assignedEnclosure.nextInspectionDate)}
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'medical' && (
            <div className="space-y-2.5">
              {loadingMedical ? (
                <p className="text-xs text-stone-500 py-4 text-center">
                  Loading clinical records...
                </p>
              ) : (
                <>
                  <div className="rounded-xl border border-[#E6ECE7] bg-white p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <HeartPulse className="w-4 h-4 text-[#15803D]" />
                      <span className="text-xs font-bold text-stone-900">Clinical Status</span>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${healthToneClass}`}>
                      {current.healthStatus}
                    </span>
                  </div>

                  {medical && medical.treatments.length > 0 && (
                    <div className="rounded-xl border border-[#E6ECE7] bg-white p-3 space-y-2">
                      <p className="text-xs font-bold text-stone-900">
                        Treatments ({medical.treatments.length})
                      </p>
                      <div className="space-y-1.5">
                        {medical.treatments.slice(0, 3).map((tr) => (
                          <div
                            key={tr.id}
                            className="p-2 rounded-lg bg-[#FAFBF9] border border-stone-100 text-xs flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-stone-900 truncate">
                                {tr.medicationName} · {tr.dosage}
                              </p>
                              <p className="text-[11px] text-stone-500 truncate">
                                {tr.frequency} · Day {tr.currentDay}/{tr.durationDays}
                              </p>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-bold shrink-0">
                              {tr.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {medical && medical.examinations.length > 0 && (
                    <div className="rounded-xl border border-[#E6ECE7] bg-white p-3 space-y-2">
                      <p className="text-xs font-bold text-stone-900">
                        Examinations ({medical.examinations.length})
                      </p>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {medical.examinations.slice(0, 4).map((ex) => (
                          <div
                            key={ex.id}
                            className="p-2 rounded-lg bg-[#FAFBF9] border border-stone-100 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-stone-900">{ex.examType}</span>
                              <span className="text-[10px] font-semibold text-stone-500">
                                {formatDisplayDate(ex.scheduledDate)}
                              </span>
                            </div>
                            <p className="text-[11px] text-stone-600 mt-0.5">
                              {ex.assessment?.findingsSummary || ex.clinicalNotes || ex.status}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {medical &&
                    medical.treatments.length === 0 &&
                    medical.examinations.length === 0 &&
                    medical.cases.length === 0 && (
                      <div className="rounded-xl border border-[#E6ECE7] bg-white p-4 text-center text-xs text-stone-500">
                        No active medical cases or treatments recorded for {current.id}.
                      </div>
                    )}
                </>
              )}
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-[#E6ECE7] bg-white p-3 space-y-2">
                <p className="text-xs font-bold text-stone-900">Acquisition &amp; Registry Record</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded-lg bg-[#FAFBF9] border border-stone-100">
                    <span className="text-[10px] text-stone-500 block">Acquisition Date</span>
                    <span className="font-bold text-stone-900">
                      {formatDisplayDate(current.acquisitionDate)}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#FAFBF9] border border-stone-100">
                    <span className="text-[10px] text-stone-500 block">Source / Origin</span>
                    <span className="font-bold text-stone-900 truncate block">
                      {current.source || '—'}
                    </span>
                  </div>
                </div>
              </div>

              {(current.fatherId || current.motherId || current.breedingCycleId) && (
                <div className="rounded-xl border border-[#DCFCE7] bg-[#F0FDF4] p-3 space-y-1.5 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-[#15803D]">
                    <Dna className="w-3.5 h-3.5" />
                    <span>Lineage &amp; Pedigree</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {current.fatherId && (
                      <button
                        type="button"
                        onClick={() => onSelectAnimalId?.(current.fatherId!)}
                        className="font-semibold text-stone-800 hover:text-[#15803D] underline"
                      >
                        ♂ Father: {current.fatherId}
                      </button>
                    )}
                    {current.motherId && (
                      <button
                        type="button"
                        onClick={() => onSelectAnimalId?.(current.motherId!)}
                        className="font-semibold text-stone-800 hover:text-[#15803D] underline"
                      >
                        ♀ Mother: {current.motherId}
                      </button>
                    )}
                    {current.breedingCycleId && (
                      <span className="px-2 py-0.5 rounded-full bg-white border border-[#BBF7D0] text-[10px] font-bold text-[#15803D]">
                        Cycle {current.breedingCycleId}
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-[#E6ECE7] bg-white p-3 flex items-center justify-between gap-2">
                <div className="text-xs">
                  <p className="font-bold text-stone-900">Record Lifecycle</p>
                  <p className="text-[11px] text-stone-500">
                    {current.archived
                      ? 'This specimen is currently archived.'
                      : 'Active registry record · QR tag enabled.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleToggleArchive()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700 shrink-0"
                >
                  {current.archived ? (
                    <>
                      <ArchiveRestore className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>Restore</span>
                    </>
                  ) : (
                    <>
                      <Archive className="w-3.5 h-3.5 text-stone-500" />
                      <span>Archive</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* History Modal (Assignment / Weight / Length) */}
      {historyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
            onClick={() => setHistoryModal(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-stone-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#EAF7EC] text-[#15803D] flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-sora text-sm font-bold text-stone-900">
                    {historyModal === 'assignment'
                      ? 'Assignment History'
                      : historyModal === 'weight'
                        ? 'Weight History'
                        : 'Length History'}
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    {current.id} · {displayName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModal(null)}
                aria-label="Close history modal"
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 max-h-80 overflow-y-auto space-y-2">
              {historyModal === 'assignment' && (
                <>
                  {movements.length === 0 ? (
                    <p className="text-xs text-stone-500 py-4 text-center">
                      No enclosure transfer movements recorded yet.
                    </p>
                  ) : (
                    movements.map((mv) => (
                      <div
                        key={mv.id}
                        className="p-2.5 rounded-xl bg-stone-50 border border-stone-200/70 text-xs space-y-0.5"
                      >
                        <p className="font-bold text-stone-900">
                          {mv.fromEnclosureId || 'Unassigned'} &rarr; {mv.toEnclosureId}
                        </p>
                        <p className="text-[11px] text-stone-600">{mv.reason || 'Transfer'}</p>
                        <p className="text-[10px] text-stone-400">
                          {formatDisplayDate(mv.movedAt)} · {mv.movedBy}
                        </p>
                      </div>
                    ))
                  )}
                </>
              )}

              {historyModal === 'weight' && (
                <>
                  {weightEntries.length === 0 ? (
                    <p className="text-xs text-stone-500 py-4 text-center">
                      No weight measurements recorded yet.
                    </p>
                  ) : (
                    weightEntries.map((entry, idx) => (
                      <div
                        key={`${entry.date}-${idx}`}
                        className="p-2.5 rounded-xl bg-stone-50 border border-stone-200/70 text-xs flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-bold text-stone-900">{entry.value} kg</p>
                          <p className="text-[11px] text-stone-500">
                            {entry.note || 'Recorded weight'}
                            {entry.recordedBy ? ` · ${entry.recordedBy}` : ''}
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold text-[#15803D]">
                          {formatDisplayDate(entry.date)}
                        </span>
                      </div>
                    ))
                  )}
                </>
              )}

              {historyModal === 'length' && (
                <>
                  {lengthEntries.length === 0 ? (
                    <p className="text-xs text-stone-500 py-4 text-center">
                      No length measurements recorded yet.
                    </p>
                  ) : (
                    lengthEntries.map((entry, idx) => (
                      <div
                        key={`${entry.date}-${idx}`}
                        className="p-2.5 rounded-xl bg-stone-50 border border-stone-200/70 text-xs flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-bold text-stone-900">{entry.value} cm</p>
                          <p className="text-[11px] text-stone-500">
                            {entry.note || 'Recorded length'}
                            {entry.recordedBy ? ` · ${entry.recordedBy}` : ''}
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold text-[#15803D]">
                          {formatDisplayDate(entry.date)}
                        </span>
                      </div>
                    ))
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
