import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Building2,
  Calendar,
  Camera,
  Check,
  Clock,
  Dna,
  Edit3,
  History,
  MapPin,
  PawPrint,
  Ruler,
  Scale,
  X,
} from 'lucide-react'
import AdminLayout from '../../../components/layout/AdminLayout'
import { AdminHeaderActions } from '../../../components/admin/AdminHeaderControls'
import {
  fetchAdminAnimalById,
  fetchSpeciesDatabase,
  updateAdminAnimal,
} from '../../../services/animalService'
import type {
  AdminAnimalRecord,
  AnimalMovementRecord,
  SpeciesRecord,
} from '../../../types/animal'

export default function AnimalProfilePage() {
  const { animalId } = useParams<{ animalId: string }>()
  const navigate = useNavigate()

  const [animal, setAnimal] = useState<AdminAnimalRecord | null>(null)
  const [movements, setMovements] = useState<AnimalMovementRecord[]>([])
  const [speciesList, setSpeciesList] = useState<SpeciesRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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
  const [draftImage, setDraftImage] = useState('')

  const photoInputRef = useRef<HTMLInputElement>(null)

  const syncDraftFromAnimal = useCallback((record: AdminAnimalRecord) => {
    setDraftName(record.name)
    setDraftMorph(record.morph)
    setDraftSex(record.sex)
    setDraftWeight(record.weightKg !== null ? String(record.weightKg) : '')
    setDraftLength(record.lengthCm !== null ? String(record.lengthCm) : '')
    setDraftBirthDate(record.birthDate)
    setDraftAcquisitionDate(record.acquisitionDate)
    setDraftSource(record.source)
    setDraftNotes(record.notes ?? '')
    setDraftImage(record.image)
  }, [])

  useEffect(() => {
    if (!animalId) return
    let cancelled = false
    Promise.all([fetchAdminAnimalById(animalId), fetchSpeciesDatabase()])
      .then(([detail, spList]) => {
        if (cancelled) return
        setAnimal(detail.animal)
        setMovements(detail.movements)
        setSpeciesList(spList)
        syncDraftFromAnimal(detail.animal)
        setError(null)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Unable to load animal profile.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [animalId, syncDraftFromAnimal])

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !animal) return

    const reader = new FileReader()
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return
      const dataUrl = reader.result
      setDraftImage(dataUrl)
      if (!editing) {
        try {
          const res = await updateAdminAnimal(animal.id, { image: dataUrl })
          setAnimal(res.animal)
        } catch (err) {
          setSaveError(err instanceof Error ? err.message : 'Unable to update photo.')
        }
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSaveChanges = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!animal) return
    setSaving(true)
    setSaveError(null)
    try {
      const res = await updateAdminAnimal(animal.id, {
        name: draftName,
        morph: draftMorph,
        sex: draftSex,
        weightKg: draftWeight.trim() !== '' ? Number(draftWeight) : null,
        lengthCm: draftLength.trim() !== '' ? Number(draftLength) : null,
        birthDate: draftBirthDate,
        acquisitionDate: draftAcquisitionDate,
        source: draftSource,
        notes: draftNotes,
        image: draftImage,
      })
      setAnimal(res.animal)
      syncDraftFromAnimal(res.animal)
      setEditing(false)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save animal updates.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleArchive = async () => {
    if (!animal) return
    setSaving(true)
    try {
      const res = await updateAdminAnimal(animal.id, { archived: !animal.archived })
      setAnimal(res.animal)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to update archive status.')
    } finally {
      setSaving(false)
    }
  }

  const speciesRecord = animal
    ? speciesList.find((s) => s.id === animal.speciesId)
    : undefined
  const morphOptions = Array.from(
    new Set([...(speciesRecord?.defaultMorphs ?? ['Normal', 'Albino']), draftMorph || 'Normal']),
  )

  return (
    <AdminLayout>
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handlePhotoUpload}
      />

      <div className="space-y-4">
        {/* Top Breadcrumb + Desktop Actions */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-stone-600">
            <button
              type="button"
              onClick={() => navigate('/admin/animals')}
              className="inline-flex items-center gap-1.5 text-stone-700 hover:text-[#15803D] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Animals</span>
            </button>
            <span className="text-stone-300">/</span>
            <span className="text-stone-900 font-bold">{animal?.id ?? animalId}</span>
          </div>

          <div className="hidden lg:block">
            <AdminHeaderActions />
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-stone-200/80 p-8 text-center text-xs text-stone-500">
            Loading animal profile...
          </div>
        ) : error || !animal ? (
          <div className="bg-white rounded-2xl border border-rose-200 p-6 space-y-3">
            <p className="text-sm font-semibold text-rose-700">
              {error ?? 'Animal record not found.'}
            </p>
            <Link
              to="/admin/animals"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803D] text-white text-xs font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Animals
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Hero Profile Summary Card */}
            <section className="bg-white rounded-2xl border border-stone-200/80 shadow-xs p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="relative shrink-0">
                  <img
                    src={editing ? draftImage : animal.image}
                    alt={animal.species}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border border-stone-200 bg-stone-100"
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    title="Update photo"
                    aria-label="Update animal photo"
                    className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[#15803D] text-white border-2 border-white flex items-center justify-center shadow-sm hover:bg-[#166534]"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] font-sora text-xs font-extrabold">
                      {animal.id}
                    </span>
                    {animal.assignmentStatus === 'Active' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-xs font-semibold">
                        <Check className="w-3 h-3 stroke-[2.5]" />
                        Active
                      </span>
                    ) : animal.assignmentStatus === 'Archived' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-600 text-xs font-semibold">
                        <Archive className="w-3 h-3" />
                        Archived
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FDF2DC] text-[#A16207] text-xs font-semibold">
                        <Clock className="w-3 h-3" />
                        Unassigned
                      </span>
                    )}
                  </div>

                  <h1 className="font-sora text-xl sm:text-2xl font-extrabold text-stone-900 truncate">
                    {animal.name ? `${animal.name}` : animal.species}
                  </h1>
                  <p className="text-xs sm:text-sm text-stone-600">
                    <span className="font-semibold text-stone-800">{animal.species}</span>{' '}
                    <span className="text-stone-400">·</span>{' '}
                    <span className="italic text-stone-500">{animal.scientificName}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {!editing ? (
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-800"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>Edit Profile</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      syncDraftFromAnimal(animal)
                      setEditing(false)
                      setSaveError(null)
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleToggleArchive()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700"
                >
                  {animal.archived ? (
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

                {animal.facilityId && (
                  <Link
                    to={`/admin/facilities/${encodeURIComponent(animal.facilityId)}?enclosure=${encodeURIComponent(animal.enclosureId ?? '')}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>View Enclosure</span>
                  </Link>
                )}
              </div>
            </section>

            {/* Details Grid or Inline Edit Form */}
            {editing ? (
              <form
                onSubmit={(e) => void handleSaveChanges(e)}
                className="bg-white rounded-2xl border border-stone-200/80 shadow-xs p-4 sm:p-5 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                  <h2 className="font-sora text-sm font-bold text-stone-900">
                    Update Specimen Record
                  </h2>
                  <p className="text-[11px] text-stone-500">
                    Species ({animal.species} · <span className="italic">{animal.scientificName}</span>) is linked from the Species Database.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Animal Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      placeholder="Optional nickname"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Morph
                    </label>
                    <select
                      value={draftMorph}
                      onChange={(e) => setDraftMorph(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                    >
                      {morphOptions.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Sex
                    </label>
                    <select
                      value={draftSex}
                      onChange={(e) =>
                        setDraftSex(e.target.value as 'Male' | 'Female' | 'Unknown')
                      }
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                    >
                      <option value="Unknown">Unspecified (—)</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Weight (kg)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={draftWeight}
                      onChange={(e) => setDraftWeight(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Length (cm)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={draftLength}
                      onChange={(e) => setDraftLength(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Birth / Hatch Date
                    </label>
                    <input
                      type="date"
                      value={draftBirthDate}
                      onChange={(e) => setDraftBirthDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Acquisition Date
                    </label>
                    <input
                      type="date"
                      value={draftAcquisitionDate}
                      onChange={(e) => setDraftAcquisitionDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Source / Origin
                    </label>
                    <input
                      type="text"
                      value={draftSource}
                      onChange={(e) => setDraftSource(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                    />
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Profile Notes
                    </label>
                    <textarea
                      rows={2}
                      value={draftNotes}
                      onChange={(e) => setDraftNotes(e.target.value)}
                      placeholder="Care notes, identifying markings, or diet notes..."
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#15803D]"
                    />
                  </div>
                </div>

                {saveError && (
                  <p className="text-xs font-medium text-rose-600">{saveError}</p>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-bold disabled:opacity-60"
                  >
                    <Check className="w-4 h-4" />
                    <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Biological & Acquisition Metadata */}
                <section className="lg:col-span-2 bg-white rounded-2xl border border-stone-200/80 shadow-xs p-4 sm:p-5 space-y-4">
                  <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
                    <PawPrint className="w-4 h-4 text-[#15803D]" />
                    <h2 className="font-sora text-sm font-bold text-stone-900">
                      Specimen Details
                    </h2>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-[#F0FDF4] border border-stone-200/60">
                      <span className="text-[11px] text-stone-500 flex items-center gap-1">
                        <Dna className="w-3 h-3 text-[#15803D]" />
                        Morph
                      </span>
                      <p className="text-xs sm:text-sm font-bold text-stone-900 mt-1">
                        {animal.morph || 'Normal'}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-[#F0FDF4] border border-stone-200/60">
                      <span className="text-[11px] text-stone-500 block">Sex</span>
                      <p className="text-xs sm:text-sm font-bold text-stone-900 mt-1">
                        {animal.sex === 'Unknown' ? 'Unspecified (—)' : animal.sex}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-[#F0FDF4] border border-stone-200/60">
                      <span className="text-[11px] text-stone-500 block">Life Stage</span>
                      <p className="text-xs sm:text-sm font-bold text-stone-900 mt-1">
                        {animal.lifeStage}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-[#F0FDF4] border border-stone-200/60">
                      <span className="text-[11px] text-stone-500 flex items-center gap-1">
                        <Scale className="w-3 h-3 text-[#15803D]" />
                        Weight
                      </span>
                      <p className="text-xs sm:text-sm font-bold text-stone-900 mt-1">
                        {animal.weightKg !== null ? `${animal.weightKg} kg` : '—'}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-[#F0FDF4] border border-stone-200/60">
                      <span className="text-[11px] text-stone-500 flex items-center gap-1">
                        <Ruler className="w-3 h-3 text-[#15803D]" />
                        Length
                      </span>
                      <p className="text-xs sm:text-sm font-bold text-stone-900 mt-1">
                        {animal.lengthCm !== null ? `${animal.lengthCm} cm` : '—'}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-[#F0FDF4] border border-stone-200/60">
                      <span className="text-[11px] text-stone-500 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-[#15803D]" />
                        Birth / Hatch
                      </span>
                      <p className="text-xs sm:text-sm font-bold text-stone-900 mt-1">
                        {animal.birthDate || '—'}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/60">
                      <span className="text-[11px] text-stone-500 block">Acquisition Date</span>
                      <p className="text-xs sm:text-sm font-bold text-stone-900 mt-1">
                        {animal.acquisitionDate || '—'}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/60 col-span-2">
                      <span className="text-[11px] text-stone-500 block">Source / Origin</span>
                      <p className="text-xs sm:text-sm font-bold text-stone-900 mt-1">
                        {animal.source || '—'}
                      </p>
                    </div>
                  </div>

                  {(animal.fatherId || animal.motherId || animal.breedingCycleId) && (
                    <div className="p-3.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-bold text-[#15803D] inline-flex items-center gap-1">
                          <Dna className="w-3.5 h-3.5" />
                          Lineage:
                        </span>
                        {animal.fatherId && (
                          <Link
                            to={`/admin/animals/${encodeURIComponent(animal.fatherId)}`}
                            className="font-semibold text-stone-800 hover:text-[#15803D] underline decoration-stone-300"
                          >
                            ♂ Father: {animal.fatherId}
                          </Link>
                        )}
                        {animal.motherId && (
                          <Link
                            to={`/admin/animals/${encodeURIComponent(animal.motherId)}`}
                            className="font-semibold text-stone-800 hover:text-[#15803D] underline decoration-stone-300"
                          >
                            ♀ Mother: {animal.motherId}
                          </Link>
                        )}
                      </div>
                      {animal.breedingCycleId && (
                        <span className="px-2 py-0.5 rounded-full bg-white border border-[#BBF7D0] text-[11px] font-bold text-[#15803D]">
                          Cycle {animal.breedingCycleId}
                        </span>
                      )}
                    </div>
                  )}

                  {animal.notes && (
                    <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/70">
                      <span className="text-[11px] font-semibold text-stone-500 block mb-1">
                        Notes
                      </span>
                      <p className="text-xs text-stone-700 leading-relaxed">{animal.notes}</p>
                    </div>
                  )}
                </section>

                {/* Location & Movement History */}
                <section className="bg-white rounded-2xl border border-stone-200/80 shadow-xs p-4 sm:p-5 space-y-4">
                  <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
                    <MapPin className="w-4 h-4 text-[#15803D]" />
                    <h2 className="font-sora text-sm font-bold text-stone-900">
                      Housing &amp; History
                    </h2>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] space-y-1">
                    <span className="text-[11px] font-semibold text-[#15803D] uppercase tracking-wider">
                      Current Location
                    </span>
                    {animal.enclosureId ? (
                      <>
                        <p className="font-sora text-sm font-bold text-stone-900">
                          {animal.enclosureId} · {animal.enclosureName}
                        </p>
                        <p className="text-xs text-stone-600">{animal.facilityName}</p>
                      </>
                    ) : (
                      <p className="text-xs font-semibold text-amber-800">
                        Not yet assigned to an enclosure
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-stone-700">
                      <History className="w-3.5 h-3.5 text-stone-500" />
                      <span>Movement Log</span>
                    </div>

                    {movements.length === 0 ? (
                      <p className="text-xs text-stone-500 py-2">
                        No enclosure transfers recorded yet.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {movements.map((mv) => (
                          <div
                            key={mv.id}
                            className="p-2.5 rounded-xl bg-stone-50 border border-stone-200/70 text-xs space-y-0.5"
                          >
                            <p className="font-semibold text-stone-800">
                              {mv.fromEnclosureId || 'Unassigned'} → {mv.toEnclosureId}
                            </p>
                            <p className="text-[11px] text-stone-600">{mv.reason}</p>
                            <p className="text-[10px] text-stone-400">
                              {mv.movedAt} · {mv.movedBy}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
