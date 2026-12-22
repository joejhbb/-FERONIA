import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Archive,
  ArchiveRestore,
  ArrowRightLeft,
  BriefcaseMedical,
  Calendar,
  Camera,
  Check,
  Clock,
  Dna,
  Edit3,
  ExternalLink,
  FileText,
  HeartPulse,
  LayoutGrid,
  MapPin,
  Plus,
  Ruler,
  Scale,
  Tag,
  X,
} from 'lucide-react'
import {
  fetchAdminAnimalById,
  fetchAnimalMedicalSummary,
  updateAdminAnimal,
  type AnimalMedicalSummary,
} from '../../../../services/animalService'
import {
  assignAnimalsToEnclosure,
  unassignAnimalFromEnclosure,
} from '../../../../services/animalAssignmentService'
import { moveAnimalBetweenEnclosures } from '../../../../services/animalMovementService'
import { fetchAllEnclosures } from '../../../../services/enclosureService'
import type {
  AdminAnimalRecord,
  AnimalMeasurementEntry,
  AnimalMovementRecord,
  SpeciesRecord,
} from '../../../../types/animal'
import type { EnrichedEnclosure } from '../../../../types/enclosure'
import { HealthStatusBadge } from './AnimalTable'

type ProfileTab = 'overview' | 'medical' | 'transactions' | 'documents'
type HistoryModalKind = 'weight' | 'length' | 'enclosure' | null
type HousingModalKind = 'assign' | 'transfer' | null

interface AnimalProfilePanelProps {
  animal: AdminAnimalRecord | null
  speciesList: SpeciesRecord[]
  onAnimalUpdated: (updated: AdminAnimalRecord) => Promise<void> | void
  onSelectAnimalId?: (animalId: string) => void
  onBreadcrumbReset?: () => void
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

export default function AnimalProfilePanel({
  animal,
  speciesList,
  onAnimalUpdated,
  onSelectAnimalId,
  onBreadcrumbReset,
}: AnimalProfilePanelProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview')
  const [detailAnimal, setDetailAnimal] = useState<AdminAnimalRecord | null>(null)
  const [movements, setMovements] = useState<AnimalMovementRecord[]>([])
  const [medical, setMedical] = useState<AnimalMedicalSummary | null>(null)
  const [loadedMedicalForId, setLoadedMedicalForId] = useState<string | null>(null)
  const [historyModal, setHistoryModal] = useState<HistoryModalKind>(null)

  const [housingModal, setHousingModal] = useState<HousingModalKind>(null)
  const [enclosures, setEnclosures] = useState<EnrichedEnclosure[]>([])
  const [loadingEnclosures, setLoadingEnclosures] = useState(false)
  const [selectedEnclosureId, setSelectedEnclosureId] = useState('')
  const [transferReason, setTransferReason] = useState('')
  const [housingSaving, setHousingSaving] = useState(false)
  const [housingError, setHousingError] = useState<string | null>(null)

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

  const reloadDetail = useCallback(
    async (id: string) => {
      const [detail, med] = await Promise.all([
        fetchAdminAnimalById(id),
        fetchAnimalMedicalSummary(id),
      ])
      setDetailAnimal(detail.animal)
      setMovements(detail.movements)
      setMedical(med)
      setLoadedMedicalForId(id)
      syncDraft(detail.animal)
      return detail.animal
    },
    [syncDraft],
  )

  useEffect(() => {
    if (!targetId) return
    let cancelled = false

    Promise.all([fetchAdminAnimalById(targetId), fetchAnimalMedicalSummary(targetId)])
      .then(([detail, med]) => {
        if (cancelled) return
        setDetailAnimal(detail.animal)
        setMovements(detail.movements)
        setMedical(med)
        setLoadedMedicalForId(targetId)
        syncDraft(detail.animal)
        setEditing(false)
        setSaveError(null)
      })
      .catch(() => {
        if (cancelled) return
        setLoadedMedicalForId(targetId)
      })

    return () => {
      cancelled = true
    }
  }, [targetId, syncDraft])

  const openHousingModal = async (kind: 'assign' | 'transfer') => {
    setHousingModal(kind)
    setHousingError(null)
    setSelectedEnclosureId('')
    setTransferReason('')
    setLoadingEnclosures(true)
    try {
      const list = await fetchAllEnclosures()
      setEnclosures(list)
    } catch (err) {
      setHousingError(err instanceof Error ? err.message : 'Unable to load enclosures.')
    } finally {
      setLoadingEnclosures(false)
    }
  }

  if (!animal) {
    return (
      <section className="bg-white rounded-2xl border border-[#E5ECE6] shadow-xs p-6 text-center">
        <p className="text-sm font-bold text-stone-800">No animal selected</p>
        <p className="text-xs text-stone-500 mt-1">
          Select an animal from the list to view its overview, medical records, transactions, and documents.
        </p>
      </section>
    )
  }

  const current = detailAnimal && detailAnimal.id === animal.id ? detailAnimal : animal
  const speciesRecord = speciesList.find((s) => s.id === current.speciesId)
  const morphOptions = Array.from(
    new Set([...(speciesRecord?.defaultMorphs ?? ['Normal', 'Albino']), draftMorph || 'Normal']),
  )
  const loadingMedical = loadedMedicalForId !== current.id
  const currentMedical = loadedMedicalForId === current.id ? medical : null

  const availableEnclosures = enclosures.filter((enc) => {
    if (enc.id === current.enclosureId) return false
    if (enc.availableSlots <= 0) return false
    return true
  })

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
      const nextRecord = await reloadDetail(current.id).catch(() => res.animal)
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

  const handleConfirmHousing = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!selectedEnclosureId) {
      setHousingError('Please select a destination enclosure.')
      return
    }
    setHousingSaving(true)
    setHousingError(null)
    try {
      if (housingModal === 'transfer' && current.enclosureId) {
        await moveAnimalBetweenEnclosures({
          animalId: current.id,
          destinationEnclosureId: selectedEnclosureId,
          reason: transferReason.trim() || 'Administrative reassignment',
          movedBy: 'Facility Admin',
        })
      } else {
        await assignAnimalsToEnclosure(selectedEnclosureId, [current.id])
      }
      const nextRecord = await reloadDetail(current.id)
      setHousingModal(null)
      await onAnimalUpdated(nextRecord)
    } catch (err) {
      setHousingError(err instanceof Error ? err.message : 'Unable to update enclosure assignment.')
    } finally {
      setHousingSaving(false)
    }
  }

  const handleUnassign = async () => {
    if (!current.enclosureId) return
    setHousingSaving(true)
    setSaveError(null)
    try {
      await unassignAnimalFromEnclosure(current.enclosureId, current.id)
      const nextRecord = await reloadDetail(current.id)
      await onAnimalUpdated(nextRecord)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to unassign animal.')
    } finally {
      setHousingSaving(false)
    }
  }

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

  const latestWeightValue = weightEntries[0]?.value ?? current.weightKg
  const latestLengthValue = lengthEntries[0]?.value ?? current.lengthCm

  const profileTabs: Array<{
    key: ProfileTab
    label: string
    icon: typeof LayoutGrid
  }> = [
    { key: 'overview', label: 'Overview', icon: LayoutGrid },
    { key: 'medical', label: 'Medical', icon: BriefcaseMedical },
    { key: 'transactions', label: 'Transactions', icon: Tag },
    { key: 'documents', label: 'Documents', icon: FileText },
  ]

  return (
    <section
      aria-label={`Profile for ${current.id}`}
      className="h-full bg-white rounded-2xl border border-[#E5ECE6] shadow-xs p-4 sm:p-5 flex flex-col gap-3.5 sm:gap-4"
    >
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handlePhotoUpload}
      />

      {/* Top Bar: Breadcrumb + Edit Button */}
      <div className="flex items-center justify-between gap-2">
        <nav aria-label="Animal breadcrumb" className="flex items-center gap-1.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => onBreadcrumbReset?.()}
            className="text-stone-600 hover:text-[#078B36] transition-colors"
          >
            Animals
          </button>
          <span className="text-stone-400" aria-hidden="true">
            &gt;
          </span>
          <span className="font-extrabold text-stone-900 tabular-nums">{current.id}</span>
        </nav>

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
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#078B36]/55 bg-white hover:bg-[#F0FDF4] text-xs font-bold text-[#078B36] transition-colors shrink-0 whitespace-nowrap"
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

      {/* Hero Profile Header */}
      <div className="flex items-start gap-3.5">
        <div className="relative shrink-0">
          <img
            src={current.image}
            alt={current.species}
            referrerPolicy="no-referrer"
            className="w-[84px] h-[84px] sm:w-[100px] sm:h-[100px] rounded-2xl object-cover border border-stone-200 bg-stone-100"
          />
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            title="Change profile image"
            aria-label="Change animal profile image"
            className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-md bg-stone-900/85 hover:bg-stone-900 text-white border border-white/80 flex items-center justify-center shadow-xs transition-colors"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#E7F8EA] text-[#078B36] text-[11px] font-extrabold tabular-nums">
              {current.id}
            </span>
            <HealthStatusBadge status={current.healthStatus} />
          </div>

          <h2 className="text-base sm:text-[19px] font-extrabold text-stone-900 leading-tight truncate">
            {current.species}
          </h2>

          <p className="text-xs italic font-medium text-stone-600 truncate">
            {current.scientificName}
            {current.name && current.name.toLowerCase() !== current.species.toLowerCase() && (
              <span className="not-italic text-stone-500"> · {current.name}</span>
            )}
          </p>

          {/* Assignment Status + Quick Assign CTA */}
          <div className="pt-1 flex flex-wrap items-center gap-2">
            {current.assignmentStatus === 'Active' && current.enclosureId ? (
              <>
                <Link
                  to={
                    current.facilityId
                      ? `/admin/facilities/${encodeURIComponent(current.facilityId)}?enclosure=${encodeURIComponent(current.enclosureId)}`
                      : '/admin/facilities'
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-stone-700 hover:text-[#078B36] transition-colors min-w-0"
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0 text-[#078B36]" />
                  <span className="truncate">
                    Enclosure: <strong className="text-stone-900">{current.enclosureId}</strong>
                    {current.facilityName ? ` · ${shortenFacility(current.facilityName)}` : ''}
                  </span>
                </Link>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E7F8EA] text-[#078B36] text-[10.5px] font-bold">
                  <Check className="w-3 h-3 stroke-[2.5]" />
                  <span>Assigned</span>
                </span>
              </>
            ) : current.assignmentStatus === 'Archived' ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-600 text-[11px] font-bold">
                <Archive className="w-3 h-3" />
                <span>Archived Record</span>
              </span>
            ) : (
              <>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-stone-700">
                  <MapPin className="w-3.5 h-3.5 shrink-0 text-stone-500" />
                  <span>Enclosure: Not Assigned</span>
                </span>
                <button
                  type="button"
                  onClick={() => void openHousingModal('assign')}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#078B36] hover:bg-[#06722C] text-white text-[11px] font-bold shadow-2xs transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3 h-3 stroke-[2.5]" />
                  <span>Assign</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setHistoryModal('enclosure')}
              title="View enclosure history"
              aria-label="View enclosure history"
              className="w-5 h-5 rounded-full text-stone-400 hover:text-[#078B36] hover:bg-[#EAF7EC] flex items-center justify-center transition-colors shrink-0"
            >
              <Clock className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {saveError && (
        <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
          {saveError}
        </div>
      )}

      {editing ? (
        <form
          onSubmit={(e) => void handleSaveEdit(e)}
          className="space-y-3 pt-2 border-t border-stone-100"
        >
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
                className="w-full px-3 py-1.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#078B36]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">Morph</label>
              <select
                value={draftMorph}
                onChange={(e) => setDraftMorph(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs focus:outline-none focus:border-[#078B36]"
              >
                {morphOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">Sex</label>
              <select
                value={draftSex}
                onChange={(e) => setDraftSex(e.target.value as 'Male' | 'Female' | 'Unknown')}
                className="w-full px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs focus:outline-none focus:border-[#078B36]"
              >
                <option value="Unknown">Unspecified (—)</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Date of Birth
              </label>
              <input
                type="date"
                value={draftBirthDate}
                onChange={(e) => setDraftBirthDate(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#078B36]"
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
                className="w-full px-3 py-1.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#078B36]"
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
                className="w-full px-3 py-1.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#078B36]"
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
                className="w-full px-3 py-1.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#078B36]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                Origin
              </label>
              <input
                type="text"
                value={draftSource}
                onChange={(e) => setDraftSource(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#078B36]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-stone-700 mb-1">Notes</label>
              <textarea
                rows={2}
                value={draftNotes}
                onChange={(e) => setDraftNotes(e.target.value)}
                placeholder="Short animal notes, intake observations, or markings..."
                className="w-full px-3 py-1.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#078B36]"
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
                  <ArchiveRestore className="w-3.5 h-3.5 text-[#078B36]" />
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
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#078B36] hover:bg-[#06722C] text-white text-xs font-bold disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      ) : (
        <>
          {/* Exact 4 Profile Tabs: 1. Overview, 2. Medical, 3. Transactions, 4. Documents */}
          <div
            role="tablist"
            aria-label="Animal detail tabs"
            className="grid grid-cols-4 gap-1 sm:gap-1.5"
          >
            {profileTabs.map(({ key, label, icon: Icon }) => {
              const active = activeTab === key
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(key)}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-1.5 sm:px-2.5 py-2 sm:py-1.5 rounded-xl sm:rounded-full text-[11px] sm:text-xs font-bold transition-colors whitespace-nowrap min-w-0 ${
                    active
                      ? 'bg-[#078B36] text-white shadow-xs'
                      : 'bg-white border border-[#E5ECE6] text-stone-800 hover:bg-[#F0FAF1] hover:text-[#078B36]'
                  }`}
                >
                  <Icon className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              )
            })}
          </div>

          {/* 1. Overview Tab (Compact 2x2 Metadata Card + 3-Column Metrics Row) */}
          {activeTab === 'overview' && (
            <div className="flex flex-col gap-3">
              {/* Morph, Date of Birth, Origin, Acquisition Date */}
              <div className="rounded-2xl border border-[#E5ECE6] bg-white shadow-2xs overflow-hidden">
                <div className="grid grid-cols-2 divide-x divide-[#EEF3EF] border-b border-[#EEF3EF]">
                  <div className="p-3.5 sm:p-4 flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[#EAF7EC] text-[#078B36] flex items-center justify-center shrink-0">
                      <Dna className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[11px] font-bold text-stone-900 leading-tight">
                        Morph
                      </span>
                      <span className="block text-xs sm:text-[13px] font-medium text-stone-700 truncate mt-0.5">
                        {current.morph || 'Normal'}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 sm:p-4 flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[#EAF7EC] text-[#078B36] flex items-center justify-center shrink-0">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[11px] font-bold text-stone-900 leading-tight">
                        Date of Birth
                      </span>
                      <span className="block text-xs sm:text-[13px] font-medium text-stone-700 tabular-nums truncate mt-0.5">
                        {formatDisplayDate(current.birthDate)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 divide-x divide-[#EEF3EF]">
                  <div className="p-3.5 sm:p-4 flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[#EAF7EC] text-[#078B36] flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[11px] font-bold text-stone-900 leading-tight">
                        Origin
                      </span>
                      <span className="block text-xs sm:text-[13px] font-medium text-stone-700 truncate mt-0.5">
                        {current.source || '—'}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 sm:p-4 flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[#EAF7EC] text-[#078B36] flex items-center justify-center shrink-0">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[11px] font-bold text-stone-900 leading-tight">
                        Acquisition Date
                      </span>
                      <span className="block text-xs sm:text-[13px] font-medium text-stone-700 tabular-nums truncate mt-0.5">
                        {formatDisplayDate(current.acquisitionDate)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sex, Latest Weight, Latest Length */}
              <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                <div className="rounded-2xl border border-[#E5ECE6] bg-white shadow-2xs p-2.5 sm:p-3.5 flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shrink-0 text-base font-extrabold ${
                      current.sex === 'Male'
                        ? 'bg-[#EFF6FF] text-[#1D72E8]'
                        : current.sex === 'Female'
                          ? 'bg-pink-50 text-[#EC4899]'
                          : 'bg-stone-100 text-stone-400'
                    }`}
                  >
                    {current.sex === 'Male' ? '♂' : current.sex === 'Female' ? '♀' : '—'}
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[11px] font-bold text-stone-900 leading-tight">
                      Sex
                    </span>
                    <span className="block text-xs sm:text-[13px] font-medium text-stone-700 truncate mt-0.5">
                      {current.sex === 'Unknown' ? 'Unspecified' : current.sex}
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E5ECE6] bg-white shadow-2xs p-2.5 sm:p-3.5 flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#EAF7EC] text-[#078B36] flex items-center justify-center shrink-0">
                    <Scale className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="block text-[11px] font-bold text-stone-900 leading-tight truncate">
                        Weight
                      </span>
                      <button
                        type="button"
                        onClick={() => setHistoryModal('weight')}
                        title="View weight history"
                        aria-label="View weight history"
                        className="w-5 h-5 rounded-full text-stone-400 hover:text-[#078B36] hover:bg-[#EAF7EC] flex items-center justify-center transition-colors shrink-0"
                      >
                        <Clock className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="block text-xs sm:text-sm font-extrabold text-stone-900 tabular-nums truncate mt-0.5">
                      {latestWeightValue !== null ? `${latestWeightValue} kg` : '—'}
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E5ECE6] bg-white shadow-2xs p-2.5 sm:p-3.5 flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#EAF7EC] text-[#078B36] flex items-center justify-center shrink-0">
                    <Ruler className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="block text-[11px] font-bold text-stone-900 leading-tight truncate">
                        Length
                      </span>
                      <button
                        type="button"
                        onClick={() => setHistoryModal('length')}
                        title="View length history"
                        aria-label="View length history"
                        className="w-5 h-5 rounded-full text-stone-400 hover:text-[#078B36] hover:bg-[#EAF7EC] flex items-center justify-center transition-colors shrink-0"
                      >
                        <Clock className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="block text-xs sm:text-sm font-extrabold text-stone-900 tabular-nums truncate mt-0.5">
                      {latestLengthValue !== null ? `${latestLengthValue} cm` : '—'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. Medical Tab */}
          {activeTab === 'medical' && (
            <div className="space-y-2.5">
              {loadingMedical ? (
                <p className="text-xs text-stone-500 py-6 text-center">
                  Loading clinical records...
                </p>
              ) : (
                <>
                  <div className="rounded-xl border border-[#E6ECE7] bg-white p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <HeartPulse className="w-4 h-4 text-[#078B36]" />
                      <span className="text-xs font-bold text-stone-900">Clinical Status</span>
                    </div>
                    <HealthStatusBadge status={current.healthStatus} />
                  </div>

                  {currentMedical && currentMedical.cases.length > 0 && (
                    <div className="rounded-xl border border-[#E6ECE7] bg-white p-3 space-y-2">
                      <p className="text-xs font-bold text-stone-900">
                        Medical Cases ({currentMedical.cases.length})
                      </p>
                      <div className="space-y-1.5">
                        {currentMedical.cases.slice(0, 3).map((c) => (
                          <div
                            key={c.id}
                            className="p-2 rounded-lg bg-[#FAFBF9] border border-stone-100 text-xs flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-stone-900 truncate">
                                {c.diagnosis || c.reportedConcern}
                              </p>
                              <p className="text-[11px] text-stone-500 truncate">
                                {c.priority} priority · Opened {formatDisplayDate(c.openedAt)}
                              </p>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[10px] font-bold shrink-0">
                              {c.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {currentMedical && currentMedical.treatments.length > 0 && (
                    <div className="rounded-xl border border-[#E6ECE7] bg-white p-3 space-y-2">
                      <p className="text-xs font-bold text-stone-900">
                        Treatments ({currentMedical.treatments.length})
                      </p>
                      <div className="space-y-1.5">
                        {currentMedical.treatments.slice(0, 3).map((tr) => (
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
                            <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#078B36] text-[10px] font-bold shrink-0">
                              {tr.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {currentMedical && currentMedical.examinations.length > 0 && (
                    <div className="rounded-xl border border-[#E6ECE7] bg-white p-3 space-y-2">
                      <p className="text-xs font-bold text-stone-900">
                        Examinations ({currentMedical.examinations.length})
                      </p>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {currentMedical.examinations.slice(0, 4).map((ex) => (
                          <div
                            key={ex.id}
                            className="p-2 rounded-lg bg-[#FAFBF9] border border-stone-100 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-stone-900">{ex.examType}</span>
                              <span className="text-[10px] font-semibold text-stone-500 tabular-nums">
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

                  {currentMedical && currentMedical.observations.length > 0 && (
                    <div className="rounded-xl border border-[#E6ECE7] bg-white p-3 space-y-2">
                      <p className="text-xs font-bold text-stone-900">
                        Keeper Observations ({currentMedical.observations.length})
                      </p>
                      <div className="space-y-1.5 max-h-36 overflow-y-auto">
                        {currentMedical.observations.slice(0, 3).map((obs) => (
                          <div
                            key={obs.id}
                            className="p-2 rounded-lg bg-[#FAFBF9] border border-stone-100 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-stone-900 truncate">
                                {obs.priority} Priority · {obs.reportedByKeeper}
                              </span>
                              <span className="text-[10px] font-semibold text-stone-500 tabular-nums shrink-0">
                                {formatDisplayDate(obs.reportedAt)}
                              </span>
                            </div>
                            <p className="text-[11px] text-stone-600 mt-0.5 line-clamp-2">
                              {obs.concern}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {currentMedical &&
                    currentMedical.treatments.length === 0 &&
                    currentMedical.examinations.length === 0 &&
                    currentMedical.cases.length === 0 &&
                    currentMedical.observations.length === 0 && (
                      <div className="rounded-xl border border-[#E6ECE7] bg-white p-4 text-center text-xs text-stone-500">
                        No medical cases, examinations, or treatments recorded for {current.id}.
                      </div>
                    )}
                </>
              )}
            </div>
          )}

          {/* 3. Transactions Tab (Housing Assignments, Transfers & Intake Log) */}
          {activeTab === 'transactions' && (
            <div className="space-y-2.5">
              {/* Current Enclosure Assignment & Actions */}
              <div className="rounded-xl border border-[#E6ECE7] bg-white p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-stone-900">Housing Assignment</p>
                    <p className="text-[11px] text-stone-600 truncate mt-0.5">
                      {current.enclosureId
                        ? `${shortenFacility(current.facilityName)} · ${current.enclosureId}${current.enclosureName ? ` (${current.enclosureName})` : ''}`
                        : 'Not currently assigned to any enclosure.'}
                    </p>
                  </div>

                  {!current.archived && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {current.enclosureId ? (
                        <>
                          <button
                            type="button"
                            disabled={housingSaving}
                            onClick={() => void openHousingModal('transfer')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#078B36] hover:bg-[#06722C] text-white text-[11px] font-bold transition-colors"
                          >
                            <ArrowRightLeft className="w-3 h-3" />
                            <span>Transfer</span>
                          </button>
                          <button
                            type="button"
                            disabled={housingSaving}
                            onClick={() => void handleUnassign()}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-[11px] font-semibold transition-colors"
                          >
                            <span>Unassign</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={housingSaving}
                          onClick={() => void openHousingModal('assign')}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#078B36] hover:bg-[#06722C] text-white text-[11px] font-bold transition-colors"
                        >
                          <Plus className="w-3 h-3 stroke-[2.5]" />
                          <span>Assign</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Intake / Acquisition Entry */}
              <div className="rounded-xl border border-[#E6ECE7] bg-white p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-stone-900">Acquisition Intake</span>
                  <span className="text-[11px] font-semibold text-stone-500 tabular-nums">
                    {formatDisplayDate(current.acquisitionDate)}
                  </span>
                </div>
                <p className="text-[11px] text-stone-600 mt-1">
                  Origin: <strong className="text-stone-800">{current.source || '—'}</strong> · Life
                  Stage: <strong className="text-stone-800">{current.lifeStage}</strong>
                </p>
              </div>

              {/* Movement & Transfer History */}
              <div className="rounded-xl border border-[#E6ECE7] bg-white p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-stone-900">
                    Transfer &amp; Movement Log ({movements.length})
                  </p>
                </div>

                {movements.length === 0 ? (
                  <p className="text-xs text-stone-500 py-2">
                    No enclosure transfers recorded for {current.id} yet.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {movements.map((mv) => (
                      <div
                        key={mv.id}
                        className="p-2.5 rounded-lg bg-[#FAFBF9] border border-stone-100 text-xs space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-stone-900">
                            {mv.fromEnclosureId || 'Unassigned'} &rarr; {mv.toEnclosureId}
                          </span>
                          <span className="text-[10px] text-stone-500 tabular-nums shrink-0">
                            {formatDisplayDate(mv.movedAt)}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-600">
                          {mv.reason || 'Enclosure transfer'} · {mv.movedBy}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. Documents Tab */}
          {activeTab === 'documents' && (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-[#E6ECE7] bg-white p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-stone-900">Registry &amp; Identity Record</p>
                  <Link
                    to={`/admin/animals/${encodeURIComponent(current.id)}`}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#078B36] hover:underline whitespace-nowrap"
                  >
                    <span>Full Profile</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded-lg bg-[#FAFBF9] border border-stone-100">
                    <span className="text-[10px] text-stone-500 block">Specimen ID</span>
                    <span className="font-bold text-stone-900 tabular-nums">{current.id}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#FAFBF9] border border-stone-100">
                    <span className="text-[10px] text-stone-500 block">Life Stage</span>
                    <span className="font-bold text-stone-900 truncate block">
                      {current.lifeStage}
                    </span>
                  </div>
                </div>
              </div>

              {(current.fatherId || current.motherId || current.breedingCycleId) && (
                <div className="rounded-xl border border-[#DCFCE7] bg-[#F0FDF4] p-3 space-y-1.5 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-[#078B36]">
                    <Dna className="w-3.5 h-3.5" />
                    <span>Lineage &amp; Pedigree</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {current.fatherId && (
                      <button
                        type="button"
                        onClick={() => onSelectAnimalId?.(current.fatherId!)}
                        className="font-semibold text-stone-800 hover:text-[#078B36] underline"
                      >
                        ♂ Father: {current.fatherId}
                      </button>
                    )}
                    {current.motherId && (
                      <button
                        type="button"
                        onClick={() => onSelectAnimalId?.(current.motherId!)}
                        className="font-semibold text-stone-800 hover:text-[#078B36] underline"
                      >
                        ♀ Mother: {current.motherId}
                      </button>
                    )}
                    {current.breedingCycleId && (
                      <span className="px-2 py-0.5 rounded-full bg-white border border-[#BBF7D0] text-[10px] font-bold text-[#078B36]">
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
                      ? 'This specimen record is currently archived.'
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
                      <ArchiveRestore className="w-3.5 h-3.5 text-[#078B36]" />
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

      {/* Assign / Transfer Enclosure Modal */}
      {housingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
            onClick={() => setHousingModal(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-stone-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#EAF7EC] text-[#078B36] flex items-center justify-center">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">
                    {housingModal === 'transfer' ? 'Transfer Enclosure' : 'Assign Enclosure'}
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    {current.id} · {current.species}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHousingModal(null)}
                aria-label="Close enclosure assignment modal"
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleConfirmHousing(e)} className="p-4 space-y-3">
              {loadingEnclosures ? (
                <p className="text-xs text-stone-500 py-4 text-center">Loading enclosures...</p>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Destination Enclosure
                    </label>
                    <select
                      value={selectedEnclosureId}
                      onChange={(e) => setSelectedEnclosureId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs text-stone-800 focus:outline-none focus:border-[#078B36]"
                    >
                      <option value="">Select an enclosure...</option>
                      {availableEnclosures.map((enc) => (
                        <option key={enc.id} value={enc.id}>
                          {enc.id} · {enc.name} ({enc.availableSlots} slot
                          {enc.availableSlots === 1 ? '' : 's'} free)
                        </option>
                      ))}
                    </select>
                  </div>

                  {housingModal === 'transfer' && (
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Transfer Reason (Optional)
                      </label>
                      <input
                        type="text"
                        value={transferReason}
                        onChange={(e) => setTransferReason(e.target.value)}
                        placeholder="e.g. Habitat upgrade, quarantine release..."
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-[#078B36]"
                      />
                    </div>
                  )}
                </>
              )}

              {housingError && (
                <p className="text-xs font-medium text-rose-600">{housingError}</p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setHousingModal(null)}
                  className="px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={housingSaving || loadingEnclosures || !selectedEnclosureId}
                  className="px-4 py-2 rounded-xl bg-[#078B36] hover:bg-[#06722C] text-white text-xs font-bold disabled:opacity-50"
                >
                  {housingSaving
                    ? 'Saving...'
                    : housingModal === 'transfer'
                      ? 'Confirm Transfer'
                      : 'Assign Animal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Measurement History Modal (Weight / Length) */}
      {historyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
            onClick={() => setHistoryModal(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-stone-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#EAF7EC] text-[#078B36] flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">
                    {historyModal === 'weight'
                      ? 'Weight History'
                      : historyModal === 'length'
                        ? 'Length History'
                        : 'Enclosure History'}
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    {current.id} · {current.species}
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
              {historyModal === 'weight' && (
                <>
                  {weightEntries.length === 0 ? (
                    <p className="text-xs text-stone-500 py-4 text-center">
                      No weight measurements recorded yet.
                    </p>
                  ) : (
                    weightEntries.map((entry, idx) => (
                      <div
                        key={`w-${entry.date}-${idx}`}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                          idx === 0
                            ? 'bg-[#F4FBF5] border-[#CBEBD0]'
                            : 'bg-stone-50 border-stone-200/70'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-bold text-stone-900 tabular-nums">
                              {entry.value} kg
                            </p>
                            {idx === 0 && (
                              <span className="px-1.5 py-0.5 rounded-full bg-[#E7F8EA] text-[#078B36] text-[10px] font-bold">
                                Latest
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-600 mt-0.5 truncate">
                            Recorded by: {entry.recordedBy || 'Registry'}
                            {entry.note ? ` · ${entry.note}` : ''}
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold text-stone-600 tabular-nums shrink-0">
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
                        key={`l-${entry.date}-${idx}`}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                          idx === 0
                            ? 'bg-[#F4FBF5] border-[#CBEBD0]'
                            : 'bg-stone-50 border-stone-200/70'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-bold text-stone-900 tabular-nums">
                              {entry.value} cm
                            </p>
                            {idx === 0 && (
                              <span className="px-1.5 py-0.5 rounded-full bg-[#E7F8EA] text-[#078B36] text-[10px] font-bold">
                                Latest
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-600 mt-0.5 truncate">
                            Recorded by: {entry.recordedBy || 'Registry'}
                            {entry.note ? ` · ${entry.note}` : ''}
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold text-stone-600 tabular-nums shrink-0">
                          {formatDisplayDate(entry.date)}
                        </span>
                      </div>
                    ))
                  )}
                </>
              )}

              {historyModal === 'enclosure' && (
                <>
                  {movements.length === 0 ? (
                    current.enclosureId ? (
                      <div className="p-3 rounded-xl border bg-[#F4FBF5] border-[#CBEBD0] flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-bold text-stone-900 tabular-nums">
                              {current.enclosureId}
                              {current.enclosureName ? ` · ${current.enclosureName}` : ''}
                            </p>
                            <span className="px-1.5 py-0.5 rounded-full bg-[#E7F8EA] text-[#078B36] text-[10px] font-bold">
                              Current
                            </span>
                          </div>
                          <p className="text-[11px] text-stone-600 mt-0.5 truncate">
                            {current.facilityName ? shortenFacility(current.facilityName) : 'Assigned enclosure'} · Recorded by: Registry
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold text-stone-600 tabular-nums shrink-0">
                          {formatDisplayDate(current.acquisitionDate)}
                        </span>
                      </div>
                    ) : (
                      <p className="text-xs text-stone-500 py-4 text-center">
                        No enclosure assignment or transfer history recorded yet.
                      </p>
                    )
                  ) : (
                    movements.map((mv, idx) => (
                      <div
                        key={mv.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                          idx === 0
                            ? 'bg-[#F4FBF5] border-[#CBEBD0]'
                            : 'bg-stone-50 border-stone-200/70'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="font-bold text-stone-900 tabular-nums">
                              {mv.fromEnclosureId || 'Unassigned'} &rarr; {mv.toEnclosureId}
                            </p>
                            {idx === 0 && (
                              <span className="px-1.5 py-0.5 rounded-full bg-[#E7F8EA] text-[#078B36] text-[10px] font-bold">
                                Latest
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-600 mt-0.5 truncate">
                            {mv.toEnclosureName && mv.toEnclosureName !== 'Unassigned'
                              ? `${mv.toEnclosureName} · `
                              : ''}
                            Recorded by: {mv.movedBy || 'Facility Admin'}
                            {mv.reason ? ` · ${mv.reason}` : ''}
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold text-stone-600 tabular-nums shrink-0">
                          {formatDisplayDate(mv.movedAt)}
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
