import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  ChevronDown,
  Image as ImageIcon,
  Info,
  Minus,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react'
import type { SpeciesRecord } from '../../../../types/animal'
import type { CreateEnclosurePayload, EnclosureType } from '../../../../types/enclosure'
import type { EnrichedFacility } from '../../../../types/facility'
import { fetchSpeciesDatabase } from '../../../../services/animalService'

const ENCLOSURE_TYPES: EnclosureType[] = [
  'Terrestrial',
  'Arboreal',
  'Aquatic',
  'Semi-Aquatic',
  'Aviary',
  'Mixed',
]

const FALLBACK_SPECIES: Pick<SpeciesRecord, 'id' | 'commonName' | 'speciesTags' | 'defaultImage'>[] = [
  {
    id: 'SPC-IGU',
    commonName: 'Green Iguana',
    speciesTags: ['Iguana', 'Reptile'],
    defaultImage: '/images/facilities/enclosure_iguana_habitat_1797225873453.jpg',
  },
  {
    id: 'SPC-PYT',
    commonName: 'Ball Python',
    speciesTags: ['Python', 'Reptile'],
    defaultImage: '/images/facilities/enclosure_python_hide_1797225874573.jpg',
  },
  {
    id: 'SPC-DRG',
    commonName: 'Bearded Dragon',
    speciesTags: ['Agamid', 'Lizard', 'Reptile'],
    defaultImage: '/images/facilities/enclosure_wood_aviary_1797225874488.jpg',
  },
  {
    id: 'SPC-GCK',
    commonName: 'Leopard Gecko',
    speciesTags: ['Gecko', 'Reptile'],
    defaultImage: '/images/facilities/enclosure_iguana_habitat_1797225873453.jpg',
  },
]

const DEFAULT_ENCLOSURE_IMAGE = '/images/facilities/enclosure_iguana_habitat_1797225873453.jpg'
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

interface AddEnclosureModalProps {
  facility: EnrichedFacility
  suggestedId: string
  existingIds?: string[]
  onClose: () => void
  onCreate: (payload: CreateEnclosurePayload) => Promise<void>
}

function HeaderWaveAccent() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-y-0 right-0 w-72 sm:w-[420px] overflow-hidden"
    >
      <svg viewBox="0 0 420 92" preserveAspectRatio="none" className="w-full h-full block">
        <defs>
          <linearGradient id="addEncWaveBack" x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stopColor="#DCFCE7" stopOpacity="0" />
            <stop offset="55%" stopColor="#BBF7D0" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#86EFAC" stopOpacity="0.6" />
          </linearGradient>
          <linearGradient id="addEncWaveFront" x1="0.1" y1="0" x2="1" y2="0.6">
            <stop offset="0%" stopColor="#DCFCE7" stopOpacity="0" />
            <stop offset="60%" stopColor="#86EFAC" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#4ADE80" stopOpacity="0.45" />
          </linearGradient>
        </defs>
        <path
          d="M40 92 Q180 78 290 44 Q355 24 420 34 L420 92 Z"
          fill="url(#addEncWaveBack)"
        />
        <path
          d="M120 92 Q245 86 335 58 Q380 44 420 50 L420 92 Z"
          fill="url(#addEncWaveFront)"
        />
      </svg>
    </div>
  )
}

function ModalSelect({
  ariaLabel,
  value,
  placeholder,
  options,
  isOpen,
  onToggle,
  onClose,
  onChange,
}: {
  ariaLabel: string
  value: string
  placeholder: string
  options: { value: string; label: string }[]
  isOpen: boolean
  onToggle: () => void
  onClose: () => void
  onChange: (next: string) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [menuStyle, setMenuStyle] = useState<{
    left: number
    width: number
    top?: number
    bottom?: number
  } | null>(null)

  useEffect(() => {
    if (!isOpen) return
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  const selected = options.find((o) => o.value === value)

  const handleTriggerClick = () => {
    if (!isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom
      const openUpward = spaceBelow < 190 && rect.top > 190
      setMenuStyle(
        openUpward
          ? { left: rect.left, width: rect.width, bottom: window.innerHeight - rect.top + 4 }
          : { left: rect.left, width: rect.width, top: rect.bottom + 4 },
      )
    }
    onToggle()
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={handleTriggerClick}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-[13.5px] bg-white transition-colors text-left focus:outline-none ${
          isOpen
            ? 'border-[#0E8F1A] ring-1 ring-[#0E8F1A]/20'
            : 'border-[#D1D5DB] hover:border-[#9CA3AF]'
        }`}
      >
        <span className={`truncate ${selected ? 'text-[#111827] font-medium' : 'text-[#4B5563]'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#111827] shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && menuStyle && options.length > 0 && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          style={{
            position: 'fixed',
            left: menuStyle.left,
            width: menuStyle.width,
            top: menuStyle.top,
            bottom: menuStyle.bottom,
          }}
          className="z-[80] bg-white rounded-xl border border-[#E5E7EB] shadow-xl py-1 max-h-52 overflow-y-auto"
        >
          {options.map((opt) => {
            const active = opt.value === value
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value)
                  onClose()
                }}
                className={`w-full px-3.5 py-2 text-left text-[13px] flex items-center justify-between gap-2 transition-colors ${
                  active
                    ? 'bg-[#E8F8EA] text-[#0E8F1A] font-semibold'
                    : 'text-[#111827] hover:bg-[#F3F4F6]'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {active && <Check className="w-3.5 h-3.5 text-[#0E8F1A] shrink-0" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function AddEnclosureModal({
  facility,
  suggestedId,
  existingIds = [],
  onClose,
  onCreate,
}: AddEnclosureModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const submittingRef = useRef(false)

  const [speciesList, setSpeciesList] = useState<
    Pick<SpeciesRecord, 'id' | 'commonName' | 'speciesTags' | 'defaultImage'>[]
  >(FALLBACK_SPECIES)
  const [name, setName] = useState('')
  const [enclosureType, setEnclosureType] = useState<EnclosureType | ''>('')
  const [selectedSpecies, setSelectedSpecies] = useState('')
  const [capacity, setCapacity] = useState(6)
  const [tempMin, setTempMin] = useState('26')
  const [tempMax, setTempMax] = useState('32')
  const [humidityMin, setHumidityMin] = useState('')
  const [humidityMax, setHumidityMax] = useState('')
  const [uploadedImage, setUploadedImage] = useState<string>('')
  const [uploadedFileName, setUploadedFileName] = useState<string>('')
  const [isDragging, setIsDragging] = useState(false)
  const [openDropdown, setOpenDropdown] = useState<'type' | 'species' | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    void fetchSpeciesDatabase()
      .then((records) => {
        if (active && Array.isArray(records) && records.length > 0) {
          setSpeciesList(records)
        }
      })
      .catch(() => {
        // Retain fallback species list if offline
      })
    return () => {
      active = false
    }
  }, [])

  // Ensure generated Enclosure ID never collides with existing IDs
  const resolvedEnclosureId = useMemo(() => {
    const normalizedExisting = new Set(existingIds.map((id) => id.trim().toUpperCase()))
    const base = suggestedId.trim().toUpperCase() || 'ENC-001'
    if (!normalizedExisting.has(base)) return base

    let maxNum = 0
    for (const id of normalizedExisting) {
      const m = id.match(/(\d+)$/)
      if (m) maxNum = Math.max(maxNum, Number(m[1]) || 0)
    }
    return `ENC-${String(maxNum + 1).padStart(3, '0')}`
  }, [suggestedId, existingIds])

  const selectedSpeciesRecord = useMemo(
    () => speciesList.find((s) => s.commonName === selectedSpecies) ?? null,
    [speciesList, selectedSpecies],
  )

  const handleImageFile = (file: File | undefined | null) => {
    if (!file) return
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png']
    const lowerName = file.name.toLowerCase()
    const validExtension =
      lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg') || lowerName.endsWith('.png')

    if (!validTypes.includes(file.type) && !validExtension) {
      setError('Please upload a JPG, JPEG, or PNG image file.')
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Enclosure image must be 5 MB or smaller.')
      return
    }

    setError(null)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedImage(reader.result)
        setUploadedFileName(file.name)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleCapacityChange = (raw: string) => {
    if (raw === '') {
      setCapacity(1)
      return
    }
    const parsed = Math.floor(Number(raw))
    if (Number.isFinite(parsed) && parsed >= 1) {
      setCapacity(parsed)
      setError(null)
    }
  }

  const validationError = useMemo(() => {
    const normalizedExisting = new Set(existingIds.map((id) => id.trim().toUpperCase()))
    if (normalizedExisting.has(resolvedEnclosureId)) {
      return `Enclosure ID "${resolvedEnclosureId}" already exists.`
    }

    if (!name.trim() || !enclosureType || !selectedSpecies) {
      return null
    }

    if (!Number.isInteger(capacity) || capacity < 1) {
      return 'Capacity must be a positive whole number.'
    }

    if (tempMin.trim() === '' || tempMax.trim() === '') {
      return null
    }

    const minT = Number(tempMin)
    const maxT = Number(tempMax)
    if (!Number.isFinite(minT) || !Number.isFinite(maxT)) {
      return 'Enter valid numeric minimum and maximum temperatures.'
    }
    if (minT > maxT) {
      return 'Minimum temperature cannot exceed maximum temperature.'
    }

    const hasHumMin = humidityMin.trim() !== ''
    const hasHumMax = humidityMax.trim() !== ''
    if (hasHumMin !== hasHumMax) {
      return 'Enter both minimum and maximum humidity, or leave both blank.'
    }
    if (hasHumMin && hasHumMax) {
      const minH = Number(humidityMin)
      const maxH = Number(humidityMax)
      if (!Number.isFinite(minH) || !Number.isFinite(maxH) || minH < 0 || maxH > 100) {
        return 'Humidity values must be between 0 and 100%.'
      }
      if (minH > maxH) {
        return 'Minimum humidity cannot exceed maximum humidity.'
      }
    }

    return null
  }, [
    existingIds,
    resolvedEnclosureId,
    name,
    enclosureType,
    selectedSpecies,
    capacity,
    tempMin,
    tempMax,
    humidityMin,
    humidityMax,
  ])

  const hasAllRequiredFields =
    name.trim().length > 0 &&
    enclosureType !== '' &&
    selectedSpecies !== '' &&
    Number.isInteger(capacity) &&
    capacity >= 1 &&
    tempMin.trim() !== '' &&
    tempMax.trim() !== ''

  const canSubmit = hasAllRequiredFields && !validationError && !submitting

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submittingRef.current) return

    if (!name.trim()) {
      setError('Enclosure Name is required.')
      return
    }
    if (!enclosureType) {
      setError('Enclosure Type is required.')
      return
    }
    if (!selectedSpecies) {
      setError('Species is required.')
      return
    }
    if (!Number.isInteger(capacity) || capacity < 1) {
      setError('Capacity must be a positive whole number.')
      return
    }
    if (tempMin.trim() === '' || tempMax.trim() === '') {
      setError('Minimum and maximum temperature are required.')
      return
    }
    if (validationError) {
      setError(validationError)
      return
    }

    const minT = Number(tempMin)
    const maxT = Number(tempMax)
    const tempString = `${minT}–${maxT}°C`

    const hasHumidity = humidityMin.trim() !== '' && humidityMax.trim() !== ''
    const humidityString = hasHumidity
      ? ` | ${Number(humidityMin)}–${Number(humidityMax)}% RH`
      : ''

    const taxonGenerics = new Set(['reptile', 'avian', 'mammal', 'amphibian'])
    const extraTags = (selectedSpeciesRecord?.speciesTags ?? []).filter(
      (tag) =>
        tag.toLowerCase() !== selectedSpecies.toLowerCase() &&
        !taxonGenerics.has(tag.toLowerCase()),
    )
    const compatibleSpecies = [selectedSpecies, ...extraTags]

    submittingRef.current = true
    setSubmitting(true)
    setError(null)
    try {
      await onCreate({
        id: resolvedEnclosureId,
        facilityId: facility.id,
        name: name.trim(),
        enclosureType,
        compatibleSpecies,
        capacity,
        environmentalRequirements: `${tempString}${humidityString}`,
        image: uploadedImage || DEFAULT_ENCLOSURE_IMAGE,
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create enclosure.')
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-enclosure-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        className="fixed inset-0 bg-stone-950/45 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full sm:max-w-[650px] bg-white rounded-t-3xl sm:rounded-3xl border border-[#E5E7EB] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header with subtle light-green wave accent */}
        <div className="relative px-6 pt-5 pb-3.5 border-b border-[#F1F5F9] overflow-hidden">
          <HeaderWaveAccent />
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2
                id="add-enclosure-title"
                className="text-[20px] sm:text-[22px] font-extrabold tracking-tight text-[#111827] leading-tight"
              >
                Add Enclosure
              </h2>
              <p className="text-[12.5px] sm:text-[13px] font-medium text-[#4B5563] truncate mt-0.5">
                {facility.name}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close add enclosure modal"
              className="p-1.5 rounded-full text-[#111827] hover:bg-white/75 transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          onScroll={(e) => {
            if (e.target === e.currentTarget && openDropdown !== null) {
              setOpenDropdown(null)
            }
          }}
          className="px-6 py-4 space-y-4 overflow-y-auto flex-1"
        >
          {(error || validationError) && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[12px] font-semibold text-[#DC2626]"
            >
              {error ?? validationError}
            </div>
          )}

          {/* Row 1: Enclosure ID (auto & read-only) + Enclosure Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="enclosure-id-readonly"
                className="block text-[13px] font-bold text-[#111827] mb-1.5"
              >
                Enclosure ID
              </label>
              <input
                id="enclosure-id-readonly"
                type="text"
                value={resolvedEnclosureId}
                readOnly
                aria-readonly="true"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#E5E7EB]/85 text-[14px] font-extrabold text-[#374151] tracking-wide cursor-default focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="enclosure-name-input"
                className="block text-[13px] font-bold text-[#111827] mb-1.5"
              >
                Enclosure Name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="enclosure-name-input"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setError(null)
                }}
                placeholder="e.g. Iguana Enclosure"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D1D5DB] bg-white text-[13.5px] text-[#111827] placeholder-[#6B7280] focus:outline-none focus:border-[#0E8F1A] focus:ring-1 focus:ring-[#0E8F1A]/20"
              />
            </div>
          </div>

          {/* Row 2: Type + Species */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[13px] font-bold text-[#111827] mb-1.5">
                Type <span className="text-[#DC2626]">*</span>
              </label>
              <ModalSelect
                ariaLabel="Type"
                value={enclosureType}
                placeholder="Select type"
                options={ENCLOSURE_TYPES.map((t) => ({ value: t, label: t }))}
                isOpen={openDropdown === 'type'}
                onToggle={() => setOpenDropdown((prev) => (prev === 'type' ? null : 'type'))}
                onClose={() => setOpenDropdown(null)}
                onChange={(val) => {
                  setEnclosureType(val as EnclosureType)
                  setError(null)
                }}
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-[#111827] mb-1.5">
                Species <span className="text-[#DC2626]">*</span>
              </label>
              <ModalSelect
                ariaLabel="Species"
                value={selectedSpecies}
                placeholder="Select species"
                options={speciesList.map((s) => ({
                  value: s.commonName,
                  label: s.commonName,
                }))}
                isOpen={openDropdown === 'species'}
                onToggle={() => setOpenDropdown((prev) => (prev === 'species' ? null : 'species'))}
                onClose={() => setOpenDropdown(null)}
                onChange={(val) => {
                  setSelectedSpecies(val)
                  setError(null)
                }}
              />
            </div>
          </div>

          {/* Row 3: Capacity Stepper | Temperature (°C) | Humidity (RH) (Optional) */}
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1.22fr_auto_1.22fr] gap-3.5 sm:gap-3 items-end pt-0.5">
            {/* Capacity Stepper */}
            <div>
              <label
                htmlFor="enclosure-capacity-input"
                className="block text-[13px] font-bold text-[#111827] mb-2 sm:mb-4"
              >
                Capacity <span className="text-[#DC2626]">*</span>
              </label>
              <div className="h-[42px] rounded-xl border border-[#86EFAC] bg-white px-2 flex items-center justify-between">
                <button
                  type="button"
                  aria-label="Decrease capacity"
                  disabled={capacity <= 1}
                  onClick={() => setCapacity((c) => Math.max(1, c - 1))}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0E8F1A] hover:bg-[#E8F8EA] disabled:opacity-35 disabled:pointer-events-none transition-colors"
                >
                  <Minus className="w-4 h-4 stroke-[2.5]" />
                </button>
                <input
                  id="enclosure-capacity-input"
                  type="number"
                  min={1}
                  step={1}
                  value={capacity}
                  onChange={(e) => handleCapacityChange(e.target.value)}
                  aria-label="Capacity value"
                  className="w-12 text-center text-[15px] font-extrabold text-[#111827] tabular-nums bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  aria-label="Increase capacity"
                  onClick={() => setCapacity((c) => c + 1)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0E8F1A] hover:bg-[#E8F8EA] transition-colors"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            </div>

            <div className="hidden sm:block w-px h-14 bg-[#E5E7EB] mb-0.5" aria-hidden="true" />

            {/* Temperature (°C) Min - Max */}
            <div>
              <span className="block text-[13px] font-bold text-[#111827] mb-1 whitespace-nowrap">
                Temperature (°C) <span className="text-[#DC2626]">*</span>
              </span>
              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-1.5">
                <div>
                  <label
                    htmlFor="enclosure-temp-min"
                    className="block text-[11px] font-medium text-[#4B5563] mb-0.5"
                  >
                    Min
                  </label>
                  <input
                    id="enclosure-temp-min"
                    type="number"
                    step="1"
                    value={tempMin}
                    onChange={(e) => {
                      setTempMin(e.target.value)
                      setError(null)
                    }}
                    placeholder="26"
                    className="w-full h-[42px] px-2 rounded-xl border border-[#D1D5DB] bg-white text-center text-[14.5px] font-bold text-[#111827] placeholder-[#9CA3AF] tabular-nums focus:outline-none focus:border-[#0E8F1A] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>
                <span className="pb-2.5 text-[#374151] font-semibold" aria-hidden="true">
                  –
                </span>
                <div>
                  <label
                    htmlFor="enclosure-temp-max"
                    className="block text-[11px] font-medium text-[#4B5563] mb-0.5"
                  >
                    Max
                  </label>
                  <input
                    id="enclosure-temp-max"
                    type="number"
                    step="1"
                    value={tempMax}
                    onChange={(e) => {
                      setTempMax(e.target.value)
                      setError(null)
                    }}
                    placeholder="32"
                    className="w-full h-[42px] px-2 rounded-xl border border-[#D1D5DB] bg-white text-center text-[14.5px] font-bold text-[#111827] placeholder-[#9CA3AF] tabular-nums focus:outline-none focus:border-[#0E8F1A] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>
              </div>
            </div>

            <div className="hidden sm:block w-px h-14 bg-[#E5E7EB] mb-0.5" aria-hidden="true" />

            {/* Humidity (RH) Optional Min - Max */}
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-[13px] font-bold text-[#111827] whitespace-nowrap">
                  Humidity (RH)
                </span>
                <span
                  title="Optional target relative humidity range (% RH)"
                  className="text-[#4B5563] inline-flex items-center"
                >
                  <Info className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-1.5">
                <div>
                  <label
                    htmlFor="enclosure-humidity-min"
                    className="block text-[11px] font-medium text-[#4B5563] mb-0.5"
                  >
                    Min
                  </label>
                  <input
                    id="enclosure-humidity-min"
                    type="number"
                    min={0}
                    max={100}
                    step="1"
                    value={humidityMin}
                    onChange={(e) => {
                      setHumidityMin(e.target.value)
                      setError(null)
                    }}
                    placeholder="60"
                    className="w-full h-[42px] px-2 rounded-xl border border-[#D1D5DB] bg-white text-center text-[14.5px] font-bold text-[#111827] placeholder-[#9CA3AF] tabular-nums focus:outline-none focus:border-[#0E8F1A] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>
                <span className="pb-2.5 text-[#374151] font-semibold" aria-hidden="true">
                  –
                </span>
                <div>
                  <label
                    htmlFor="enclosure-humidity-max"
                    className="block text-[11px] font-medium text-[#4B5563] mb-0.5"
                  >
                    Max
                  </label>
                  <input
                    id="enclosure-humidity-max"
                    type="number"
                    min={0}
                    max={100}
                    step="1"
                    value={humidityMax}
                    onChange={(e) => {
                      setHumidityMax(e.target.value)
                      setError(null)
                    }}
                    placeholder="80"
                    className="w-full h-[42px] px-2 rounded-xl border border-[#D1D5DB] bg-white text-center text-[14.5px] font-bold text-[#111827] placeholder-[#9CA3AF] tabular-nums focus:outline-none focus:border-[#0E8F1A] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Row 4: Enclosure Image Upload (Optional) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 pt-1">
            <label className="text-[13px] font-bold text-[#111827] sm:w-[118px] shrink-0">
              Enclosure Image
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              onChange={(e) => {
                handleImageFile(e.target.files?.[0])
                e.target.value = ''
              }}
              className="hidden"
            />

            {uploadedImage ? (
              <div className="flex-1 rounded-2xl border-[1.5px] border-dashed border-[#86EFAC] bg-[#F4FBF6] px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={uploadedImage}
                    alt="Selected enclosure preview"
                    className="w-16 h-12 rounded-xl object-cover border border-[#DCFCE7] shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-bold text-[#111827] truncate">
                      {uploadedFileName || 'Enclosure image selected'}
                    </p>
                    <p className="text-[11px] font-medium text-[#15803D]">
                      Ready to save with enclosure
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F9FAFB] text-[11.5px] font-bold text-[#111827]"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Replace</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUploadedImage('')
                      setUploadedFileName('')
                    }}
                    aria-label="Remove uploaded enclosure image"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#FECACA] bg-white hover:bg-[#FEF2F2] text-[11.5px] font-bold text-[#DC2626]"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setIsDragging(false)
                  handleImageFile(e.dataTransfer.files?.[0])
                }}
                className={`flex-1 rounded-2xl border-[1.5px] border-dashed px-4 py-3.5 transition-colors flex items-center justify-center gap-3.5 cursor-pointer ${
                  isDragging
                    ? 'border-[#0E8F1A] bg-[#E8F8EA]'
                    : 'border-[#D1D5DB] bg-white hover:border-[#0E8F1A] hover:bg-[#F4FBF6]/60'
                }`}
              >
                <ImageIcon className="w-7 h-7 text-[#4B5563] stroke-[1.6] shrink-0" />
                <div className="text-left">
                  <p className="text-[13.5px] font-semibold text-[#374151] leading-snug">
                    Upload Image (Optional)
                  </p>
                  <p className="text-[11.5px] text-[#6B7280] leading-tight mt-0.5">
                    JPG, JPEG, PNG (Max 5 MB)
                  </p>
                </div>
              </button>
            )}
          </div>

          {/* Bottom-right Footer Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#F1F5F9]">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl border-[1.5px] border-[#0E8F1A] bg-white hover:bg-[#F0FDF4] text-[#0E8F1A] text-[13.5px] font-bold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="px-6 py-2.5 rounded-xl bg-[#0B8E15] hover:bg-[#097511] text-white text-[13.5px] font-bold shadow-xs transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {submitting ? 'Adding...' : 'Add Enclosure'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
