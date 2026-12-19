import { useState } from 'react'
import { Droplet, LayoutGrid, Leaf, MapPin, Thermometer, X } from 'lucide-react'
import type { FacilityAnimalRecord } from '../../../../types/animal'
import type { EnrichedEnclosure } from '../../../../types/enclosure'
import type { EnrichedFacility } from '../../../../types/facility'
import AddAnimalsModal from './AddAnimalsModal'
import AssignedAnimals from './AssignedAnimals'
import EnclosureStatus from './EnclosureStatus'
import InspectionRecordsModal from './InspectionRecordsModal'
import MoveAnimalModal from './MoveAnimalModal'

interface EnclosureQuickViewProps {
  enclosure: EnrichedEnclosure
  animals: FacilityAnimalRecord[]
  facilities: EnrichedFacility[]
  allEnclosures: EnrichedEnclosure[]
  onClose: () => void
  onRefresh: () => Promise<void> | void
}

function parseEnvironmentMetrics(raw: string): { temperature: string; humidity: string } {
  const parts = raw
    .split('|')
    .map((p) => p.trim())
    .filter(Boolean)

  if (parts.length >= 2) {
    return {
      temperature: parts[0],
      humidity: parts.slice(1).join(' · '),
    }
  }

  const tempMatch = raw.match(/[\d.–-]+\s*°\s*[CF]/i)
  const humMatch = raw.match(/[\d.–-]+\s*%\s*(?:RH)?/i)

  if (tempMatch || humMatch) {
    return {
      temperature: tempMatch ? tempMatch[0].trim() : raw,
      humidity: humMatch ? humMatch[0].trim() : 'Ambient',
    }
  }

  return {
    temperature: raw || '26–32°C',
    humidity: '60–80% RH',
  }
}

function HeaderWildlifeBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-y-0 right-0 w-72 sm:w-96 overflow-hidden"
    >
      <svg
        viewBox="0 0 380 128"
        preserveAspectRatio="none"
        className="w-full h-full block"
      >
        <defs>
          <linearGradient id="encModalHillBack" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#DCFCE7" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#BBF7D0" stopOpacity="0.6" />
          </linearGradient>
          <linearGradient id="encModalHillFront" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#BBF7D0" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#4ADE80" stopOpacity="0.55" />
          </linearGradient>
        </defs>

        <path
          d="M70 128 Q165 78 265 92 Q325 100 380 62 L380 128 Z"
          fill="url(#encModalHillBack)"
        />
        <path
          d="M125 128 Q220 96 300 105 Q348 110 380 86 L380 128 Z"
          fill="url(#encModalHillFront)"
        />

        {/* Subtle lizard silhouette on hillside */}
        <g transform="translate(262, 68)" fill="#16A34A" fillOpacity="0.34">
          <path d="M4 34 C14 29 24 24 32 23 C39 22 44 17 50 11 C55 6 62 4 68 6 C72 8 73 11 69 14 C65 16 60 17 56 20 L58 32 L53 32 L51 22 C45 25 39 26 33 28 L37 36 L32 36 L28 29 C19 30 10 34 2 38 Z" />
        </g>

        {/* Small leaf sprig */}
        <g fill="#22C55E" fillOpacity="0.38">
          <path d="M350 112 C345 96 350 82 360 76 C363 90 359 104 350 112 Z" />
          <path d="M354 114 C362 98 372 90 380 88 C377 101 368 111 354 114 Z" />
        </g>
      </svg>
    </div>
  )
}

export default function EnclosureQuickView({
  enclosure,
  animals,
  facilities,
  allEnclosures,
  onClose,
  onRefresh,
}: EnclosureQuickViewProps) {
  const [failedImgUrl, setFailedImgUrl] = useState<string | null>(null)
  const [addAnimalsOpen, setAddAnimalsOpen] = useState(false)
  const [transferOpen, setTransferOpen] = useState(false)
  const [inspectionOpen, setInspectionOpen] = useState(false)

  const primarySpecies = enclosure.compatibleSpecies[0] ?? 'Mixed'
  const { temperature, humidity } = parseEnvironmentMetrics(enclosure.environmentalRequirements)
  const assignedAnimals = animals.filter((a) => !a.archived && a.enclosureId === enclosure.id)
  const imgFailed = !enclosure.image || failedImgUrl === enclosure.image

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${enclosure.id} ${enclosure.name} Quick View`}
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      >
        {/* Subtle dark overlay keeping Facility Details visible behind */}
        <div
          className="fixed inset-0 bg-stone-950/45 backdrop-blur-[1px]"
          onClick={onClose}
        />

        {/* Centered Modal on Desktop / Bottom Sheet on Mobile */}
        <div className="relative z-10 w-full sm:max-w-[820px] bg-white rounded-t-3xl sm:rounded-3xl border border-[#E5E7EB] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
          {/* Enclosure Header with wildlife-themed green decorative background */}
          <div className="relative px-4 pt-4 pb-3.5 sm:px-6 sm:pt-5 sm:pb-4 bg-white overflow-hidden">
            <HeaderWildlifeBackdrop />

            <div className="relative z-10 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                {imgFailed ? (
                  <div className="w-24 h-16 sm:w-36 sm:h-24 rounded-2xl bg-[#EEF9F0] border border-[#DCFCE7] flex items-center justify-center text-[#15803D] shrink-0">
                    <LayoutGrid className="w-7 h-7" />
                  </div>
                ) : (
                  <img
                    src={enclosure.image}
                    alt={`${enclosure.id} ${enclosure.name}`}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedImgUrl(enclosure.image)}
                    className="w-24 h-16 sm:w-36 sm:h-24 rounded-2xl object-cover border border-[#E5E7EB] bg-[#F7F9F7] shrink-0 shadow-xs"
                  />
                )}

                <div className="min-w-0">
                  <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-[#15803D] text-white text-[11.5px] font-extrabold tracking-wide">
                    {enclosure.id}
                  </span>
                  <h2 className="text-[19px] sm:text-[26px] font-extrabold text-[#111827] tracking-tight leading-tight truncate mt-1">
                    {enclosure.name}
                  </h2>
                  <p className="inline-flex items-center gap-1.5 text-[12px] sm:text-[13.5px] font-medium text-[#1F2937] mt-1 max-w-full">
                    <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#15803D] shrink-0" />
                    <span className="truncate">{enclosure.facilityName}</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close enclosure quick view"
                className="p-2 rounded-full text-[#111827] hover:bg-[#F3F4F6]/80 transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Modal Body */}
          <div className="px-4 pb-4 sm:px-6 sm:pb-6 space-y-3.5 sm:space-y-4 overflow-y-auto">
            {/* Compact Horizontal 4-Metric Information Bar */}
            <div className="bg-white rounded-2xl border border-[#ECEFEF] shadow-[0_2px_8px_rgba(15,23,42,0.03)] grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#ECEFEF]">
              <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center gap-2.5 min-w-0">
                <LayoutGrid className="w-5 h-5 text-[#15803D] shrink-0" />
                <div className="min-w-0">
                  <span className="block text-[11px] font-medium text-[#4B5563] leading-tight">
                    Type
                  </span>
                  <span className="block text-[13px] sm:text-[14px] font-extrabold text-[#111827] truncate mt-0.5">
                    {enclosure.enclosureType}
                  </span>
                </div>
              </div>

              <div
                className="px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center gap-2.5 min-w-0"
                title={enclosure.compatibleSpecies.join(', ')}
              >
                <Leaf className="w-5 h-5 text-[#15803D] shrink-0" />
                <div className="min-w-0">
                  <span className="block text-[11px] font-medium text-[#4B5563] leading-tight">
                    Species
                  </span>
                  <span className="block text-[13px] sm:text-[14px] font-extrabold text-[#111827] truncate mt-0.5">
                    {primarySpecies}
                  </span>
                </div>
              </div>

              <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center gap-2.5 min-w-0">
                <Thermometer className="w-5 h-5 text-[#15803D] shrink-0" />
                <div className="min-w-0">
                  <span className="block text-[11px] font-medium text-[#4B5563] leading-tight">
                    Temperature
                  </span>
                  <span className="block text-[13px] sm:text-[14px] font-extrabold text-[#111827] truncate tabular-nums mt-0.5">
                    {temperature}
                  </span>
                </div>
              </div>

              <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center gap-2.5 min-w-0">
                <Droplet className="w-5 h-5 text-[#15803D] shrink-0" />
                <div className="min-w-0">
                  <span className="block text-[11px] font-medium text-[#4B5563] leading-tight">
                    Humidity
                  </span>
                  <span className="block text-[13px] sm:text-[14px] font-extrabold text-[#111827] truncate tabular-nums mt-0.5">
                    {humidity}
                  </span>
                </div>
              </div>
            </div>

            {/* Two Side-by-Side Sections on Desktop, Stacked on Mobile */}
            <div className="grid grid-cols-1 md:grid-cols-[1.22fr_0.92fr] gap-4 items-stretch">
              <AssignedAnimals
                enclosure={enclosure}
                animals={animals}
                onOpenAddAnimals={() => setAddAnimalsOpen(true)}
                onOpenTransfer={() => setTransferOpen(true)}
                onCloseQuickView={onClose}
              />

              <EnclosureStatus
                enclosure={enclosure}
                onOpenInspectionRecords={() => setInspectionOpen(true)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Add Animals Selection Modal (Single unified compatible list) */}
      {addAnimalsOpen && (
        <AddAnimalsModal
          enclosure={enclosure}
          animals={animals}
          onClose={() => setAddAnimalsOpen(false)}
          onAssigned={onRefresh}
        />
      )}

      {/* View Inspection Records Modal */}
      {inspectionOpen && (
        <InspectionRecordsModal
          enclosure={enclosure}
          onClose={() => setInspectionOpen(false)}
          onInspectionLogged={onRefresh}
        />
      )}

      {/* Transfer Animals Modal */}
      {transferOpen && (
        <MoveAnimalModal
          assignedAnimals={assignedAnimals}
          currentEnclosure={enclosure}
          facilities={facilities}
          allEnclosures={allEnclosures}
          onClose={() => setTransferOpen(false)}
          onMoved={onRefresh}
        />
      )}
    </>
  )
}
