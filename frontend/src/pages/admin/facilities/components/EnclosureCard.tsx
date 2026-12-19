import { useEffect, useRef, useState } from 'react'
import {
  ChevronRight,
  Eye,
  LayoutGrid,
  MoreVertical,
  PawPrint,
  Pencil,
  QrCode,
} from 'lucide-react'
import type { EnclosureOperationalStatus, EnrichedEnclosure } from '../../../../types/enclosure'
import OccupancyRing from './OccupancyRing'

interface EnclosureCardProps {
  enclosure: EnrichedEnclosure
  highlighted?: boolean
  onOpenQuickView: (enclosure: EnrichedEnclosure) => void
  onGenerateQr: (enclosure: EnrichedEnclosure) => void
  onEdit: (enclosure: EnrichedEnclosure) => void
}

function getStatusBadgeClasses(status: EnclosureOperationalStatus): string {
  if (status === 'Maintenance') {
    return 'bg-[#FEF3C7] text-[#B45309]'
  }
  if (status === 'Inactive') {
    return 'bg-[#F3F4F6] text-[#4B5563]'
  }
  return 'bg-[#DCFCE7] text-[#15803D]'
}

export default function EnclosureCard({
  enclosure,
  highlighted = false,
  onOpenQuickView,
  onGenerateQr,
  onEdit,
}: EnclosureCardProps) {
  const [imgFailed, setImgFailed] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [menuOpen])

  const occupancyPercent =
    enclosure.capacity > 0
      ? Math.min(100, Math.round((enclosure.assignedCount / enclosure.capacity) * 100))
      : 0

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpenQuickView(enclosure)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpenQuickView(enclosure)
        }
      }}
      className={`group relative bg-white rounded-2xl border shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:border-[#15803D]/55 hover:shadow-[0_6px_16px_rgba(21,128,61,0.07)] transition-all cursor-pointer p-3.5 sm:p-4 lg:p-5 h-full flex items-stretch gap-3.5 sm:gap-4 lg:gap-5 ${
        highlighted ? 'border-[#15803D] ring-2 ring-[#DCFCE7]' : 'border-[#ECEFEF]'
      }`}
    >
      {/* Left Enclosure Photo */}
      {imgFailed || !enclosure.image ? (
        <div className="w-28 h-20 sm:w-44 md:w-48 lg:w-56 sm:h-auto sm:min-h-[124px] rounded-xl bg-[#EEF9F0] border border-[#DCFCE7] flex items-center justify-center text-[#15803D] shrink-0">
          <LayoutGrid className="w-8 h-8" />
        </div>
      ) : (
        <img
          src={enclosure.image}
          alt={`${enclosure.id} ${enclosure.name}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-28 h-20 sm:w-44 md:w-48 lg:w-56 sm:h-auto sm:min-h-[124px] rounded-xl object-cover border border-[#E5E7EB]/70 bg-[#F7F9F7] shrink-0"
        />
      )}

      {/* Right Content Stack */}
      <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5 sm:py-1">
        {/* Top Row: ID + Name on left, Status Badge + 3-dot Action Menu on right */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[16px] sm:text-[18px] font-extrabold text-[#111827] leading-tight truncate">
              {enclosure.id}
            </p>
            <p className="text-[13px] sm:text-[14px] font-medium text-[#4B5563] leading-snug truncate mt-1">
              {enclosure.name}
            </p>
          </div>

          <div
            ref={menuRef}
            className="flex items-center gap-1.5 shrink-0 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <span
              className={`inline-flex items-center px-3 py-0.5 rounded-full text-[11.5px] font-bold whitespace-nowrap ${getStatusBadgeClasses(
                enclosure.operationalStatus,
              )}`}
            >
              {enclosure.operationalStatus}
            </span>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setMenuOpen((prev) => !prev)
              }}
              aria-label={`Actions for ${enclosure.id}`}
              aria-expanded={menuOpen}
              className="p-1.5 rounded-lg text-[#4B5563] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-1.5 w-44 bg-white rounded-xl border border-[#E5E7EB] shadow-lg py-1.5 z-30"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    onOpenQuickView(enclosure)
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-semibold text-[#1F2937] hover:bg-[#F0FDF4] hover:text-[#15803D] flex items-center gap-2 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View Details</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    onEdit(enclosure)
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-semibold text-[#1F2937] hover:bg-[#F0FDF4] hover:text-[#15803D] flex items-center gap-2 transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Enclosure</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    onGenerateQr(enclosure)
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-semibold text-[#1F2937] hover:bg-[#F0FDF4] hover:text-[#15803D] flex items-center gap-2 transition-colors"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Generate QR</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Row: Occupancy count / max capacity + circular ring % + right arrow */}
        <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-[#F3F4F6]">
          <div className="flex items-center gap-4 sm:gap-6 min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <div className="w-7 h-7 rounded-full bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
                <PawPrint className="w-4 h-4" />
              </div>
              <span className="text-[14px] sm:text-[15px] font-extrabold text-[#111827] tabular-nums whitespace-nowrap">
                {enclosure.assignedCount} / {enclosure.capacity}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <OccupancyRing percent={occupancyPercent} size={24} strokeWidth={3.6} />
              <span className="text-[14px] sm:text-[15px] font-extrabold text-[#111827] tabular-nums whitespace-nowrap">
                {occupancyPercent}%
              </span>
            </div>
          </div>

          <ChevronRight
            aria-hidden="true"
            className="w-4 h-4 sm:w-5 sm:h-5 text-[#111827] group-hover:text-[#15803D] transition-colors shrink-0"
          />
        </div>
      </div>
    </div>
  )
}
