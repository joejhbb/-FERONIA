import { useMemo, useRef, useState } from 'react'
import {
  Calendar,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Info,
  Layers,
  Link2,
  PawPrint,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react'
import { registerAnimalBatch } from '../../../../services/animalService'
import type { AdminAnimalRecord, SpeciesRecord } from '../../../../types/animal'
import SpeciesQuickCreateCard from './SpeciesQuickCreateCard'

interface AddAnimalsModalProps {
  speciesList: SpeciesRecord[]
  onSpeciesAdded: (species: SpeciesRecord) => void
  onClose: () => void
  onRegistered: (created: AdminAnimalRecord[]) => void
}

interface DraftAnimalEntry {
  uid: string
  speciesId: string
  speciesCustomized: boolean
  morph: string
  morphCustomized: boolean
  birthDate: string
  birthDateCustomized: boolean
  name: string
  sex: 'Unknown' | 'Male' | 'Female'
  weightKg: string
  lengthCm: string
  image: string
  overrideOpen: boolean
}

const SOURCE_OPTIONS = [
  'Breeder',
  'Captive Bred (In-House)',
  'Rescue / Confiscation',
  'Partner Facility Transfer',
  'Wildlife Rehabilitation Center',
]

function getDefaultTodayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

function getDefaultBirthIso(): string {
  const date = new Date()
  date.setMonth(date.getMonth() - 4)
  return date.toISOString().slice(0, 10)
}

function buildEntry(
  uid: string,
  speciesId: string,
  morph: string,
  birthDate: string,
): DraftAnimalEntry {
  return {
    uid,
    speciesId,
    speciesCustomized: false,
    morph,
    morphCustomized: false,
    birthDate,
    birthDateCustomized: false,
    name: '',
    sex: 'Unknown',
    weightKg: '',
    lengthCm: '',
    image: '',
    overrideOpen: false,
  }
}

export default function AddAnimalsModal({
  speciesList,
  onSpeciesAdded,
  onClose,
  onRegistered,
}: AddAnimalsModalProps) {
  const defaultSpeciesId = speciesList[0]?.id ?? ''
  const [acquisitionDate, setAcquisitionDate] = useState(getDefaultTodayIso)
  const [source, setSource] = useState('Breeder')

  const [applySameDetails, setApplySameDetails] = useState(true)
  const [showSharedTooltip, setShowSharedTooltip] = useState(false)
  const [sharedSpeciesId, setSharedSpeciesId] = useState(defaultSpeciesId)
  const [sharedMorph, setSharedMorph] = useState('Normal')
  const [sharedBirthDate, setSharedBirthDate] = useState(getDefaultBirthIso)

  const entryCounterRef = useRef(4)
  const [entries, setEntries] = useState<DraftAnimalEntry[]>(() => {
    const initialBirth = getDefaultBirthIso()
    return [
      buildEntry('entry-1', defaultSpeciesId, 'Normal', initialBirth),
      buildEntry('entry-2', defaultSpeciesId, 'Normal', initialBirth),
      buildEntry('entry-3', defaultSpeciesId, 'Normal', initialBirth),
    ]
  })
  // Mobile cards start collapsed matching screenshot, tapping expands any row cleanly
  const [expandedMobileUid, setExpandedMobileUid] = useState<string>('')

  const [speciesCreatorTarget, setSpeciesCreatorTarget] = useState<'shared' | string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const photoUploadTargetUidRef = useRef<string | null>(null)

  const speciesById = useMemo(
    () => new Map(speciesList.map((s) => [s.id, s])),
    [speciesList],
  )

  const sharedSpecies = speciesById.get(sharedSpeciesId) ?? speciesList[0]
  const sharedMorphOptions = Array.from(
    new Set([...(sharedSpecies?.defaultMorphs ?? ['Normal', 'Albino']), sharedMorph || 'Normal']),
  )

  const getPlaceholderName = (speciesId: string, index: number) => {
    const sp = speciesById.get(speciesId)
    if (!sp) return `Specimen ${index + 1}`
    const firstWord = sp.commonName.split(' ')[0]
    return `${firstWord.slice(0, 5)}ie ${index + 1}`
  }

  const handleCountChange = (rawValue: string) => {
    const parsed = Number.parseInt(rawValue, 10)
    if (!Number.isFinite(parsed)) return
    const nextCount = Math.max(1, Math.min(25, parsed))

    setEntries((prev) => {
      if (nextCount === prev.length) return prev
      if (nextCount < prev.length) {
        return prev.slice(0, nextCount)
      }
      const next = [...prev]
      while (next.length < nextCount) {
        const uid = `entry-${entryCounterRef.current}`
        entryCounterRef.current += 1
        next.push(
          buildEntry(
            uid,
            applySameDetails ? sharedSpeciesId : defaultSpeciesId,
            applySameDetails ? sharedMorph : 'Normal',
            applySameDetails ? sharedBirthDate : getDefaultBirthIso(),
          ),
        )
      }
      return next
    })
  }

  const handleToggleApplySame = () => {
    const nextValue = !applySameDetails
    setApplySameDetails(nextValue)
    if (nextValue) {
      setEntries((prev) =>
        prev.map((entry) => ({
          ...entry,
          speciesId: entry.speciesCustomized ? entry.speciesId : sharedSpeciesId,
          morph: entry.morphCustomized ? entry.morph : sharedMorph,
          birthDate: entry.birthDateCustomized ? entry.birthDate : sharedBirthDate,
        })),
      )
    }
  }

  const handleSharedSpeciesChange = (nextSpeciesId: string) => {
    if (nextSpeciesId === '__ADD_NEW__') {
      setSpeciesCreatorTarget('shared')
      return
    }
    setSharedSpeciesId(nextSpeciesId)
    if (applySameDetails) {
      setEntries((prev) =>
        prev.map((entry) =>
          entry.speciesCustomized ? entry : { ...entry, speciesId: nextSpeciesId },
        ),
      )
    }
  }

  const handleSharedMorphChange = (nextMorph: string) => {
    setSharedMorph(nextMorph)
    if (applySameDetails) {
      setEntries((prev) =>
        prev.map((entry) =>
          entry.morphCustomized ? entry : { ...entry, morph: nextMorph },
        ),
      )
    }
  }

  const handleSharedBirthDateChange = (nextBirthDate: string) => {
    setSharedBirthDate(nextBirthDate)
    if (applySameDetails) {
      setEntries((prev) =>
        prev.map((entry) =>
          entry.birthDateCustomized ? entry : { ...entry, birthDate: nextBirthDate },
        ),
      )
    }
  }

  const updateEntry = (uid: string, patch: Partial<DraftAnimalEntry>) => {
    setEntries((prev) =>
      prev.map((item) => (item.uid === uid ? { ...item, ...patch } : item)),
    )
  }

  const handleEntrySpeciesChange = (uid: string, nextSpeciesId: string) => {
    if (nextSpeciesId === '__ADD_NEW__') {
      setSpeciesCreatorTarget(uid)
      return
    }
    const matchesShared = applySameDetails && nextSpeciesId === sharedSpeciesId
    updateEntry(uid, {
      speciesId: nextSpeciesId,
      speciesCustomized: !matchesShared && applySameDetails,
    })
  }

  const handleEntryMorphChange = (uid: string, nextMorph: string) => {
    const matchesShared = applySameDetails && nextMorph === sharedMorph
    updateEntry(uid, {
      morph: nextMorph,
      morphCustomized: !matchesShared && applySameDetails,
    })
  }

  const handleEntryBirthDateChange = (uid: string, nextBirthDate: string) => {
    const matchesShared = applySameDetails && nextBirthDate === sharedBirthDate
    updateEntry(uid, {
      birthDate: nextBirthDate,
      birthDateCustomized: !matchesShared && applySameDetails,
    })
  }

  const handleResetEntryShared = (uid: string) => {
    updateEntry(uid, {
      speciesId: sharedSpeciesId,
      speciesCustomized: false,
      morph: sharedMorph,
      morphCustomized: false,
      birthDate: sharedBirthDate,
      birthDateCustomized: false,
    })
  }

  const handleRemoveEntry = (uid: string) => {
    if (entries.length <= 1) return
    setEntries((prev) => prev.filter((item) => item.uid !== uid))
  }

  const triggerPhotoUpload = (uid: string) => {
    photoUploadTargetUidRef.current = uid
    fileInputRef.current?.click()
  }

  const handlePhotoFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    const targetUid = photoUploadTargetUidRef.current
    event.target.value = ''
    if (!file || !targetUid) return

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateEntry(targetUid, { image: reader.result })
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSpeciesCreated = (newSpecies: SpeciesRecord) => {
    onSpeciesAdded(newSpecies)
    if (speciesCreatorTarget === 'shared') {
      handleSharedSpeciesChange(newSpecies.id)
    } else if (speciesCreatorTarget) {
      handleEntrySpeciesChange(speciesCreatorTarget, newSpecies.id)
    }
    setSpeciesCreatorTarget(null)
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!acquisitionDate.trim()) {
      setError('Acquisition Date is required.')
      return
    }
    if (!source.trim()) {
      setError('Source / Origin is required.')
      return
    }
    if (entries.length === 0) {
      setError('Add at least one animal entry.')
      return
    }

    for (let i = 0; i < entries.length; i += 1) {
      const item = entries[i]
      if (!item.speciesId || !speciesById.has(item.speciesId)) {
        setError(`Animal #${i + 1} requires a valid Species from the Species Database.`)
        return
      }
      if (!item.birthDate.trim()) {
        setError(`Animal #${i + 1} requires a Birth / Hatch Date.`)
        return
      }
    }

    setSubmitting(true)
    setError(null)
    try {
      const payload = {
        acquisitionDate,
        source,
        entries: entries.map((item) => ({
          speciesId: item.speciesId,
          birthDate: item.birthDate,
          name: item.name.trim() || undefined,
          morph: item.morph.trim() || 'Normal',
          sex: item.sex,
          weightKg: item.weightKg.trim() !== '' ? Number(item.weightKg) : null,
          lengthCm: item.lengthCm.trim() !== '' ? Number(item.lengthCm) : null,
          image: item.image || undefined,
        })),
      }
      const res = await registerAnimalBatch(payload)
      onRegistered(res.animals)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register animals.')
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-animals-modal-title"
    >
      <div
        className="fixed inset-0 bg-stone-950/45 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handlePhotoFileChange}
      />

      <div className="relative z-10 w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-4xl bg-white sm:rounded-3xl border border-stone-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 flex items-center justify-between gap-3 shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
              <PawPrint className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="add-animals-modal-title"
                className="font-sora text-lg sm:text-xl font-extrabold text-stone-900 leading-tight"
              >
                Add Animals
              </h2>
              <p className="text-xs text-stone-500">Register one or more animal records.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Add Animals modal"
            className="p-2 rounded-xl text-stone-500 hover:text-stone-800 hover:bg-stone-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex-1 overflow-y-auto px-4 pb-4 sm:px-6 sm:pb-6 space-y-4"
        >
          {/* 1. Acquisition Details */}
          <section className="rounded-2xl border border-stone-200/80 shadow-2xs overflow-hidden bg-white">
            <div className="bg-[#DCFCE7] px-4 py-2.5 flex items-center gap-2 border-b border-[#BBF7D0]">
              <Calendar className="w-4 h-4 text-[#15803D]" />
              <h3 className="font-sora text-xs sm:text-sm font-bold text-stone-900">
                Acquisition Details
              </h3>
            </div>
            <div className="p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-stone-800 mb-1.5">
                  Acquisition Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={acquisitionDate}
                  onChange={(e) => setAcquisitionDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm text-stone-800 focus:outline-none focus:border-[#15803D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-800 mb-1.5">
                  Source / Origin <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    required
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    className="w-full appearance-none px-3 py-2 pr-8 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm text-stone-800 focus:outline-none focus:border-[#15803D]"
                  >
                    {SOURCE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-stone-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>
            </div>
          </section>

          {/* 2. Group Details */}
          <section className="rounded-2xl border border-stone-200/80 shadow-2xs overflow-hidden bg-white">
            <div className="bg-[#DCFCE7] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#BBF7D0]">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#15803D]" />
                <h3 className="font-sora text-xs sm:text-sm font-bold text-stone-900">
                  Group Details
                </h3>
              </div>

              <div className="flex items-center gap-2 relative">
                <button
                  type="button"
                  role="switch"
                  aria-checked={applySameDetails}
                  aria-label="Apply same details to all animals"
                  onClick={handleToggleApplySame}
                  className={`relative inline-flex h-5.5 w-10 shrink-0 items-center rounded-full transition-colors ${
                    applySameDetails ? 'bg-[#15803D]' : 'bg-stone-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                      applySameDetails ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
                <span className="text-[11px] sm:text-xs font-medium text-stone-700">
                  Apply same details to all animals
                </span>
                <button
                  type="button"
                  onClick={() => setShowSharedTooltip((prev) => !prev)}
                  onMouseEnter={() => setShowSharedTooltip(true)}
                  onMouseLeave={() => setShowSharedTooltip(false)}
                  aria-label="Info about group details"
                  className="text-stone-400 hover:text-stone-700"
                >
                  <Info className="w-3.5 h-3.5" />
                </button>
                {showSharedTooltip && (
                  <div className="absolute right-0 top-7 z-20 w-64 rounded-xl bg-stone-900 text-white text-[11px] p-2.5 shadow-lg">
                    Applies Species, Morph, and Birth / Hatch Date across all entries. You can still override individual entries if needed.
                  </div>
                )}
              </div>
            </div>

            <div className="p-3.5 sm:p-4 space-y-3">
              {applySameDetails ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {/* Number of Animals */}
                  <div>
                    <label
                      htmlFor="batch-animal-count"
                      className="block text-xs font-semibold text-stone-800 mb-1.5"
                    >
                      Number of Animals <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="batch-animal-count"
                      type="number"
                      min={1}
                      max={25}
                      value={entries.length}
                      onChange={(e) => handleCountChange(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm font-semibold text-center text-stone-900 focus:outline-none focus:border-[#15803D]"
                    />
                  </div>

                  {/* Species */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5 gap-1">
                      <label className="text-xs font-semibold text-stone-800">
                        Species <span className="text-rose-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setSpeciesCreatorTarget('shared')}
                        className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#15803D] hover:underline"
                      >
                        <Plus className="w-3 h-3" />
                        <span>New</span>
                      </button>
                    </div>
                    <div className="relative">
                      <select
                        value={sharedSpeciesId}
                        onChange={(e) => handleSharedSpeciesChange(e.target.value)}
                        className="w-full appearance-none px-3 py-2 pr-7 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm text-stone-800 focus:outline-none focus:border-[#15803D]"
                      >
                        {speciesList.map((sp) => (
                          <option key={sp.id} value={sp.id}>
                            {sp.commonName}
                          </option>
                        ))}
                        <option value="__ADD_NEW__">+ Add New Species...</option>
                      </select>
                      <ChevronDown className="w-4 h-4 text-stone-400 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
                    </div>
                    {sharedSpecies && (
                      <p className="mt-1 text-[10px] italic text-stone-500 truncate">
                        {sharedSpecies.scientificName}
                      </p>
                    )}
                  </div>

                  {/* Morph */}
                  <div>
                    <label className="block text-xs font-semibold text-stone-800 mb-1.5">
                      Morph
                    </label>
                    <div className="relative">
                      <select
                        value={sharedMorph}
                        onChange={(e) => handleSharedMorphChange(e.target.value)}
                        className="w-full appearance-none px-3 py-2 pr-7 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm text-stone-800 focus:outline-none focus:border-[#15803D]"
                      >
                        {sharedMorphOptions.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-stone-400 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  {/* Birth / Hatch Date */}
                  <div>
                    <label className="block text-xs font-semibold text-stone-800 mb-1.5">
                      Birth / Hatch Date
                    </label>
                    <input
                      type="date"
                      value={sharedBirthDate}
                      onChange={(e) => handleSharedBirthDateChange(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm text-stone-800 focus:outline-none focus:border-[#15803D]"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <label
                      htmlFor="batch-animal-count-off"
                      className="text-xs font-bold text-stone-800"
                    >
                      Number of Animals <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="batch-animal-count-off"
                      type="number"
                      min={1}
                      max={25}
                      value={entries.length}
                      onChange={(e) => handleCountChange(e.target.value)}
                      className="w-24 px-3 py-1.5 rounded-xl border border-stone-200 text-xs sm:text-sm font-semibold text-center text-stone-900 focus:outline-none focus:border-[#15803D]"
                    />
                  </div>
                  <p className="text-xs text-stone-500">
                    Specify Species, Morph, and Birth / Hatch Date individually on each animal entry below.
                  </p>
                </div>
              )}

              {speciesCreatorTarget !== null && (
                <SpeciesQuickCreateCard
                  onCreated={handleSpeciesCreated}
                  onCancel={() => setSpeciesCreatorTarget(null)}
                />
              )}
            </div>
          </section>

          {/* 3. Animal Entries */}
          <section className="rounded-2xl border border-stone-200/80 shadow-2xs overflow-hidden bg-white">
            <div className="bg-[#DCFCE7] px-4 py-2.5 flex items-center justify-between gap-2 border-b border-[#BBF7D0]">
              <div className="flex items-center gap-2">
                <PawPrint className="w-4 h-4 text-[#15803D]" />
                <h3 className="font-sora text-xs sm:text-sm font-bold text-stone-900">
                  Animal Entries
                </h3>
              </div>
              {!applySameDetails && (
                <button
                  type="button"
                  onClick={() => setSpeciesCreatorTarget(entries[0]?.uid ?? 'shared')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D] hover:underline"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add New Species</span>
                </button>
              )}
            </div>

            {/* Desktop Clean Entries Table */}
            <div className="hidden md:block">
              <div className="grid grid-cols-[28px_58px_minmax(170px,1.5fr)_110px_96px_96px_64px] gap-2.5 px-4 py-2.5 border-b border-stone-100 text-xs font-bold text-stone-800 items-center">
                <span>#</span>
                <span>Photo</span>
                <span>
                  Animal Name <span className="font-normal text-stone-400">(Optional)</span>
                </span>
                <span>Sex</span>
                <span>Weight (kg)</span>
                <span>Length (cm)</span>
                <span className="sr-only">Actions</span>
              </div>

              <div className="divide-y divide-stone-100">
                {entries.map((entry, idx) => {
                  const entrySpecies = speciesById.get(entry.speciesId) ?? speciesList[0]
                  const previewImg = entry.image || entrySpecies?.defaultImage || ''
                  const hasCustomOverride =
                    applySameDetails &&
                    (entry.speciesCustomized || entry.morphCustomized || entry.birthDateCustomized)
                  const showPerRowDetails = !applySameDetails || entry.overrideOpen || hasCustomOverride

                  const entryMorphOptions = Array.from(
                    new Set([
                      ...(entrySpecies?.defaultMorphs ?? ['Normal', 'Albino']),
                      entry.morph || 'Normal',
                    ]),
                  )

                  return (
                    <div key={entry.uid} className="px-4 py-2.5 bg-white hover:bg-stone-50/40">
                      <div className="grid grid-cols-[28px_58px_minmax(170px,1.5fr)_110px_96px_96px_64px] gap-2.5 items-center">
                        <span className="text-xs font-extrabold text-stone-800">{idx + 1}</span>

                        {/* Photo + bottom-right camera badge */}
                        <button
                          type="button"
                          onClick={() => triggerPhotoUpload(entry.uid)}
                          title="Upload animal photo"
                          className="relative w-12 h-9 rounded-lg overflow-visible group shrink-0"
                        >
                          <img
                            src={previewImg}
                            alt={entrySpecies?.commonName ?? 'Animal'}
                            className="w-full h-full object-cover rounded-lg border border-stone-200 bg-stone-100"
                          />
                          <span className="absolute -bottom-1 -right-1 w-4.5 h-4.5 rounded-full bg-white border border-stone-200 text-[#15803D] flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                            <Camera className="w-2.5 h-2.5" />
                          </span>
                        </button>

                        {/* Optional Animal Name */}
                        <input
                          type="text"
                          value={entry.name}
                          onChange={(e) => updateEntry(entry.uid, { name: e.target.value })}
                          placeholder={getPlaceholderName(entry.speciesId, idx)}
                          className="w-full px-3 py-1.5 rounded-lg border border-stone-200 text-xs sm:text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#15803D]"
                        />

                        {/* Sex */}
                        <div className="relative">
                          <select
                            aria-label={`Animal ${idx + 1} Sex`}
                            value={entry.sex}
                            onChange={(e) =>
                              updateEntry(entry.uid, {
                                sex: e.target.value as DraftAnimalEntry['sex'],
                              })
                            }
                            className="w-full appearance-none px-2.5 py-1.5 pr-7 rounded-lg border border-stone-200 bg-white text-xs sm:text-sm text-stone-800 focus:outline-none focus:border-[#15803D]"
                          >
                            <option value="Unknown">—</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 text-stone-400 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
                        </div>

                        {/* Weight */}
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={entry.weightKg}
                          onChange={(e) => updateEntry(entry.uid, { weightKg: e.target.value })}
                          placeholder="0.0"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs sm:text-sm text-stone-800 focus:outline-none focus:border-[#15803D]"
                        />

                        {/* Length */}
                        <input
                          type="number"
                          min="0"
                          step="0.1"
                          value={entry.lengthCm}
                          onChange={(e) => updateEntry(entry.uid, { lengthCm: e.target.value })}
                          placeholder="0"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs sm:text-sm text-stone-800 focus:outline-none focus:border-[#15803D]"
                        />

                        {/* Customize toggle + Trash */}
                        <div className="flex items-center justify-end gap-1">
                          {applySameDetails && (
                            <button
                              type="button"
                              onClick={() =>
                                updateEntry(entry.uid, { overrideOpen: !entry.overrideOpen })
                              }
                              title="Customize species, morph, or birth date for this animal"
                              aria-label={`Customize details for animal ${idx + 1}`}
                              className={`p-1.5 rounded-lg transition-colors ${
                                hasCustomOverride
                                  ? 'text-amber-700 bg-amber-50 hover:bg-amber-100'
                                  : entry.overrideOpen
                                    ? 'text-[#15803D] bg-emerald-50'
                                    : 'text-stone-400 hover:text-[#15803D] hover:bg-stone-100'
                              }`}
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={entries.length <= 1}
                            onClick={() => handleRemoveEntry(entry.uid)}
                            aria-label={`Remove animal entry ${idx + 1}`}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Optional / Toggle-Off Individual Species, Morph, Birth Date Controls */}
                      {showPerRowDetails && (
                        <div className="mt-2.5 ml-9 p-2.5 rounded-xl bg-stone-50/90 border border-stone-200/70 flex flex-wrap items-center gap-3 text-[11px]">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-stone-600">
                              Species{!applySameDetails && <span className="text-rose-500"> *</span>}:
                            </span>
                            <select
                              aria-label={`Animal ${idx + 1} Species`}
                              value={entry.speciesId}
                              onChange={(e) => handleEntrySpeciesChange(entry.uid, e.target.value)}
                              className="px-2 py-1 rounded-lg border border-stone-200 bg-white text-[11px] font-medium text-stone-800 focus:outline-none focus:border-[#15803D]"
                            >
                              {speciesList.map((sp) => (
                                <option key={sp.id} value={sp.id}>
                                  {sp.commonName}
                                </option>
                              ))}
                              <option value="__ADD_NEW__">+ Add New Species...</option>
                            </select>
                            {entrySpecies && (
                              <span className="italic text-stone-500">
                                ({entrySpecies.scientificName})
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-stone-600">Morph:</span>
                            <select
                              aria-label={`Animal ${idx + 1} Morph`}
                              value={entry.morph}
                              onChange={(e) => handleEntryMorphChange(entry.uid, e.target.value)}
                              className="px-2 py-1 rounded-lg border border-stone-200 bg-white text-[11px] font-medium text-stone-800 focus:outline-none focus:border-[#15803D]"
                            >
                              {entryMorphOptions.map((m) => (
                                <option key={m} value={m}>
                                  {m}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-stone-600">
                              Birth / Hatch{!applySameDetails && <span className="text-rose-500"> *</span>}:
                            </span>
                            <input
                              type="date"
                              aria-label={`Animal ${idx + 1} Birth / Hatch Date`}
                              value={entry.birthDate}
                              onChange={(e) =>
                                handleEntryBirthDateChange(entry.uid, e.target.value)
                              }
                              className="px-2 py-1 rounded-lg border border-stone-200 bg-white text-[11px] font-medium text-stone-800 focus:outline-none focus:border-[#15803D]"
                            />
                          </div>

                          {applySameDetails && (
                            hasCustomOverride ? (
                              <button
                                type="button"
                                onClick={() => handleResetEntryShared(entry.uid)}
                                className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold hover:bg-amber-100"
                              >
                                <span>Custom · Reset</span>
                                <RotateCcw className="w-2.5 h-2.5" />
                              </button>
                            ) : (
                              <span className="ml-auto inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] font-semibold">
                                <Link2 className="w-2.5 h-2.5" />
                                Shared
                              </span>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Mobile Compact Card List (Matching image_068df648.png mobile cards) */}
            <div className="md:hidden divide-y divide-stone-100">
              {entries.map((entry, idx) => {
                const isExpanded = expandedMobileUid === entry.uid || !applySameDetails
                const entrySpecies = speciesById.get(entry.speciesId) ?? speciesList[0]
                const previewImg = entry.image || entrySpecies?.defaultImage || ''
                const entryMorphOptions = Array.from(
                  new Set([
                    ...(entrySpecies?.defaultMorphs ?? ['Normal', 'Albino']),
                    entry.morph || 'Normal',
                  ]),
                )

                const summaryBits = [
                  entry.sex === 'Unknown' ? '—' : entry.sex,
                  entry.weightKg ? `${entry.weightKg} kg` : '— kg',
                  entry.lengthCm ? `${entry.lengthCm} cm` : '— cm',
                ].join(' • ')

                return (
                  <div key={entry.uid} className="bg-white">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedMobileUid((prev) => (prev === entry.uid ? '' : entry.uid))
                      }
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xs font-extrabold text-stone-800 w-3 shrink-0">
                          {idx + 1}
                        </span>
                        {previewImg && (
                          <img
                            src={previewImg}
                            alt={entrySpecies?.commonName ?? 'Animal'}
                            className="w-11 h-9 rounded-lg object-cover border border-stone-200 shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-stone-900 truncate">
                            {entry.name || getPlaceholderName(entry.speciesId, idx)}
                          </p>
                          <p className="text-[11px] text-stone-500 truncate">{summaryBits}</p>
                        </div>
                      </div>

                      <ChevronRight
                        className={`w-4 h-4 text-stone-400 shrink-0 transition-transform ${
                          isExpanded ? 'rotate-90' : ''
                        }`}
                      />
                    </button>

                    {isExpanded && (
                      <div className="px-3.5 pb-3.5 pt-2 border-t border-stone-100 space-y-2.5 bg-stone-50/50">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => triggerPhotoUpload(entry.uid)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-semibold text-stone-700"
                          >
                            <Camera className="w-3.5 h-3.5 text-[#15803D]" />
                            <span>{entry.image ? 'Change Photo' : 'Upload Photo'}</span>
                          </button>

                          {entries.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveEntry(entry.uid)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          )}
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                            Animal Name (Optional)
                          </label>
                          <input
                            type="text"
                            value={entry.name}
                            onChange={(e) => updateEntry(entry.uid, { name: e.target.value })}
                            placeholder={getPlaceholderName(entry.speciesId, idx)}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs"
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                              Sex
                            </label>
                            <select
                              value={entry.sex}
                              onChange={(e) =>
                                updateEntry(entry.uid, {
                                  sex: e.target.value as DraftAnimalEntry['sex'],
                                })
                              }
                              className="w-full px-2 py-2 rounded-xl bg-white border border-stone-200 text-xs"
                            >
                              <option value="Unknown">—</option>
                              <option value="Male">Male</option>
                              <option value="Female">Female</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                              Weight (kg)
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={entry.weightKg}
                              onChange={(e) => updateEntry(entry.uid, { weightKg: e.target.value })}
                              placeholder="0.0"
                              className="w-full px-2.5 py-2 rounded-xl bg-white border border-stone-200 text-xs"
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
                              value={entry.lengthCm}
                              onChange={(e) => updateEntry(entry.uid, { lengthCm: e.target.value })}
                              placeholder="0"
                              className="w-full px-2.5 py-2 rounded-xl bg-white border border-stone-200 text-xs"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2 pt-1">
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-[11px] font-semibold text-stone-700">
                                Species <span className="text-rose-500">*</span>
                              </label>
                              {applySameDetails && (
                                entry.speciesCustomized ? (
                                  <button
                                    type="button"
                                    onClick={() => handleResetEntryShared(entry.uid)}
                                    className="text-[10px] font-semibold text-amber-700 inline-flex items-center gap-1"
                                  >
                                    Custom <RotateCcw className="w-2.5 h-2.5" />
                                  </button>
                                ) : (
                                  <span className="text-[10px] font-semibold text-[#15803D] inline-flex items-center gap-0.5">
                                    <Link2 className="w-2.5 h-2.5" /> Shared
                                  </span>
                                )
                              )}
                            </div>
                            <select
                              value={entry.speciesId}
                              onChange={(e) => handleEntrySpeciesChange(entry.uid, e.target.value)}
                              className="w-full px-3 py-2 rounded-xl bg-white border border-stone-200 text-xs"
                            >
                              {speciesList.map((sp) => (
                                <option key={sp.id} value={sp.id}>
                                  {sp.commonName}
                                </option>
                              ))}
                              <option value="__ADD_NEW__">+ Add New Species...</option>
                            </select>
                            {entrySpecies && (
                              <p className="mt-0.5 text-[10px] italic text-stone-500">
                                {entrySpecies.scientificName}
                              </p>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                                Morph
                              </label>
                              <select
                                value={entry.morph}
                                onChange={(e) => handleEntryMorphChange(entry.uid, e.target.value)}
                                className="w-full px-2.5 py-2 rounded-xl bg-white border border-stone-200 text-xs"
                              >
                                {entryMorphOptions.map((m) => (
                                  <option key={m} value={m}>
                                    {m}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-stone-700 mb-1">
                                Birth / Hatch Date
                              </label>
                              <input
                                type="date"
                                value={entry.birthDate}
                                onChange={(e) =>
                                  handleEntryBirthDateChange(entry.uid, e.target.value)
                                }
                                className="w-full px-2.5 py-2 rounded-xl bg-white border border-stone-200 text-xs"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {/* Footer CTA */}
          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-bold shadow-sm transition-colors disabled:opacity-60"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>
                {submitting
                  ? 'Registering...'
                  : `Register Animals (${entries.length})`}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
