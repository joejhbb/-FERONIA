import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  FileText,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import type { EnrichedEnclosure } from '../../../../types/enclosure'

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

function formatInspectionDate(isoDate: string): string {
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const year = Number(parts[0])
  const monthIdx = Number(parts[1]) - 1
  const day = Number(parts[2])
  if (!Number.isFinite(year) || monthIdx < 0 || monthIdx > 11 || !Number.isFinite(day)) {
    return isoDate
  }
  return `${MONTHS_SHORT[monthIdx]} ${day}, ${year}`
}

interface EnclosureStatusProps {
  enclosure: EnrichedEnclosure
  onOpenInspectionRecords: () => void
}

export default function EnclosureStatus({
  enclosure,
  onOpenInspectionRecords,
}: EnclosureStatusProps) {
  return (
    <section
      aria-label="Enclosure Status"
      className="bg-white rounded-2xl border border-[#ECEFEF] shadow-[0_2px_8px_rgba(15,23,42,0.03)] overflow-hidden flex flex-col justify-between h-full"
    >
      <div>
        {/* Soft green header */}
        <div className="px-4 py-2.5 sm:py-3 bg-[#EEF9F0] border-b border-[#DCFCE7] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0" />
          <h3 className="text-[14px] sm:text-[15px] font-extrabold text-[#111827]">
            Enclosure Status
          </h3>
        </div>

        <div className="p-4 space-y-3.5">
          {/* Non-interactive Centered Status Indicator */}
          <div className="flex justify-center py-0.5">
            <span
              aria-label={`Enclosure condition: ${enclosure.condition}`}
              className={`inline-flex items-center justify-center gap-2 px-7 py-2 rounded-full border text-[15px] sm:text-[16px] font-extrabold select-none cursor-default ${
                enclosure.condition === 'Good'
                  ? 'bg-[#DCFCE7] border-[#BBF7D0] text-[#15803D]'
                  : enclosure.condition === 'Needs Attention'
                    ? 'bg-[#FEF3C7] border-[#FDE68A] text-[#B45309]'
                    : 'bg-[#FEE2E2] border-[#FECACA] text-[#DC2626]'
              }`}
            >
              {enclosure.condition === 'Good' ? (
                <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0" aria-hidden="true" />
              ) : enclosure.condition === 'Needs Attention' ? (
                <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0" aria-hidden="true" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-[#DC2626] shrink-0" aria-hidden="true" />
              )}
              <span>{enclosure.condition}</span>
            </span>
          </div>

          <div className="border-t border-[#F3F4F6]" />

          {/* Last Inspection & Next Inspection */}
          <div className="space-y-3">
            <div className="flex items-start gap-2.5">
              <Calendar className="w-5 h-5 text-[#15803D] mt-0.5 shrink-0" />
              <div>
                <p className="text-[12.5px] font-extrabold text-[#111827] leading-tight">
                  Last Inspection
                </p>
                <p className="text-[12px] font-medium text-[#4B5563] tabular-nums mt-0.5">
                  {formatInspectionDate(enclosure.lastInspectionDate)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Calendar className="w-5 h-5 text-[#15803D] mt-0.5 shrink-0" />
              <div>
                <p className="text-[12.5px] font-extrabold text-[#111827] leading-tight">
                  Next Inspection
                </p>
                <p className="text-[12px] font-medium text-[#4B5563] tabular-nums mt-0.5">
                  {formatInspectionDate(enclosure.nextInspectionDate)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom View Inspection Records Button */}
      <div className="p-3.5 pt-2">
        <button
          type="button"
          onClick={onOpenInspectionRecords}
          className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border-[1.5px] border-[#15803D]/65 bg-white hover:bg-[#F0FDF4] text-[#15803D] text-xs sm:text-[13px] font-bold transition-colors"
        >
          <FileText className="w-4 h-4 shrink-0" />
          <span>View Inspection Records</span>
        </button>
      </div>
    </section>
  )
}
