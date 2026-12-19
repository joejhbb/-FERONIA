import { useState } from 'react'
import { Building2, ChevronRight, Home, LayoutGrid, PawPrint, Store } from 'lucide-react'
import type { EnrichedFacility } from '../../../../types/facility'
import OccupancyRing from './OccupancyRing'

interface FacilityCardProps {
  facility: EnrichedFacility
  highlighted?: boolean
  onSelect: (facility: EnrichedFacility) => void
}

function getFacilityCategoryMeta(facility: EnrichedFacility) {
  const lower = facility.name.toLowerCase()
  if (facility.id === 'FAC-01' || lower.includes('main facility')) {
    return { label: 'Main Facility', Icon: Home }
  }
  if (facility.id === 'FAC-02' || lower.includes('front store')) {
    return { label: 'Front Store', Icon: Store }
  }
  if (facility.id === 'FAC-03' || lower.includes('additional')) {
    return { label: 'Additional Facility', Icon: Building2 }
  }
  return { label: 'Facility Site', Icon: Building2 }
}

export default function FacilityCard({
  facility,
  highlighted = false,
  onSelect,
}: FacilityCardProps) {
  const [imgFailed, setImgFailed] = useState(false)
  const { label: badgeLabel, Icon: BadgeIcon } = getFacilityCategoryMeta(facility)

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(facility)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect(facility)
        }
      }}
      className={`group bg-white rounded-2xl border shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:border-[#15803D]/55 hover:shadow-[0_6px_18px_rgba(21,128,61,0.08)] transition-all cursor-pointer p-3.5 sm:p-4 flex flex-col ${
        highlighted ? 'border-[#15803D] ring-2 ring-[#DCFCE7]' : 'border-[#ECEFEF]'
      }`}
    >
      {/* Large Wildlife Facility Photo */}
      <div className="relative w-full h-44 sm:h-48 lg:h-auto lg:flex-1 lg:min-h-[210px] rounded-xl overflow-hidden bg-[#F7F9F7] border border-[#E5E7EB]/70">
        {imgFailed || !facility.image ? (
          <div className="w-full h-full bg-[#EEF9F0] flex items-center justify-center text-[#15803D]">
            <Building2 className="w-10 h-10" />
          </div>
        ) : (
          <img
            src={facility.image}
            alt={facility.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
        )}

        {/* Top-left crisp facility type tag */}
        <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/95 backdrop-blur-xs shadow-xs border border-black/5">
          <BadgeIcon className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
          <span className="text-[11.5px] font-bold text-[#111827] leading-none">
            {badgeLabel}
          </span>
        </div>

        {facility.status === 'Maintenance' && (
          <div className="absolute top-2.5 right-2.5 inline-flex items-center px-2.5 py-1 rounded-lg bg-[#FEF3C7]/95 text-[#B45309] shadow-xs border border-[#FDE68A] text-[11px] font-bold leading-none">
            Maintenance
          </div>
        )}
      </div>

      {/* Facility Title, Description, and Right Detail Button */}
      <div className="flex items-start justify-between gap-3 pt-3.5 pb-3">
        <div className="min-w-0">
          <h3 className="text-[15.5px] sm:text-[16px] font-extrabold text-[#111827] leading-snug line-clamp-2">
            {facility.name}
          </h3>
          <p className="text-[13px] font-medium text-[#4B5563] mt-0.5 truncate">
            {facility.shortDescription}
          </p>
        </div>

        <span
          aria-hidden="true"
          className="w-8 h-8 rounded-full border border-[#E5E7EB] bg-white group-hover:bg-[#EEF9F0] group-hover:border-[#15803D]/40 flex items-center justify-center text-[#1F2937] group-hover:text-[#15803D] transition-colors shrink-0 mt-0.5"
        >
          <ChevronRight className="w-4 h-4" />
        </span>
      </div>

      {/* Bottom 3-Metric Row: Animals, Enclosures, Occupancy */}
      <div className="mt-auto pt-3 border-t border-[#F3F4F6] grid grid-cols-3 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-full bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
            <PawPrint className="w-4 h-4" />
          </div>
          <div className="min-w-0 leading-tight">
            <span className="block text-[16px] sm:text-[17px] font-extrabold text-[#111827] tabular-nums leading-none">
              {facility.totalAnimals}
            </span>
            <span className="block text-[11px] font-medium text-[#6B7280] mt-0.5 truncate">
              Animals
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-full bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
            <LayoutGrid className="w-4 h-4" />
          </div>
          <div className="min-w-0 leading-tight">
            <span className="block text-[16px] sm:text-[17px] font-extrabold text-[#111827] tabular-nums leading-none">
              {facility.totalEnclosures}
            </span>
            <span className="block text-[11px] font-medium text-[#6B7280] mt-0.5 truncate">
              Enclosures
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <OccupancyRing percent={facility.occupancyPercent} size={30} strokeWidth={3.6} />
          <div className="min-w-0 leading-tight">
            <span className="block text-[16px] sm:text-[17px] font-extrabold text-[#111827] tabular-nums leading-none">
              {facility.occupancyPercent}%
            </span>
            <span className="block text-[11px] font-medium text-[#6B7280] mt-0.5 truncate">
              Occupancy
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
