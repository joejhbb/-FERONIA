import { Link } from 'react-router-dom'
import { Box, Calendar, CheckCircle2, Egg, Info, Package, X } from 'lucide-react'
import type {
  BreedingCycleRecord,
  BreedingForecastSummary,
} from '../../../../types/healthBreeding'

export function SupplyForecastModal({
  forecast,
  onClose,
}: {
  forecast: BreedingForecastSummary
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="supply-forecast-title"
        className="relative z-10 w-full max-w-lg bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="supply-forecast-title"
                className="font-sora text-base font-extrabold text-stone-900"
              >
                Supply Forecast
              </h2>
              <p className="text-[11px] font-semibold text-[#15803D]">
                Estimated planning projection only
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close supply forecast modal"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5">
          <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] p-3 flex items-start gap-2.5 text-xs text-stone-700">
            <Info className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
            <p>
              Forecast values reflect <span className="font-bold">estimated projections</span>{' '}
              across {forecast.expectedHatchingsCount} active clutch
              {forecast.expectedHatchingsCount === 1 ? '' : 'es'} (~
              {forecast.estimatedExpectedOffspring} expected viable offspring) and are kept separate
              from actual breeding records.
            </p>
          </div>

          <div className="space-y-2">
            {forecast.supplyItems.map((item) => (
              <div
                key={item.item}
                className="rounded-xl border border-stone-200/80 bg-white px-3.5 py-2.5 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Box className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-stone-900">{item.item}</p>
                    <p className="text-[11px] text-stone-500 mt-0.5">{item.purpose}</p>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold whitespace-nowrap shrink-0">
                  {item.estimatedQuantity}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-stone-100 bg-stone-50/50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export function CompletedCycleDetailModal({
  cycle,
  onClose,
  onOpenRegisterHatchlings,
}: {
  cycle: BreedingCycleRecord
  onClose: () => void
  onOpenRegisterHatchlings: (cycle: BreedingCycleRecord) => void
}) {
  const remainingHatchlings = Math.max(
    0,
    (cycle.hatchedCount ?? 0) - cycle.registeredHatchlingIds.length,
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="completed-cycle-detail-title"
        className="relative z-10 w-full max-w-lg bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="completed-cycle-detail-title"
                className="font-sora text-base font-extrabold text-stone-900"
              >
                {cycle.id} · {cycle.species}
              </h2>
              <p className="text-xs text-stone-500">
                Pair {cycle.pairCode} ({cycle.maleId} × {cycle.femaleId}) · {cycle.cycleName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cycle details modal"
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] p-2.5 text-center">
              <span className="text-[11px] text-stone-500 block">Total Eggs</span>
              <span className="font-sora text-lg font-extrabold text-stone-900">
                {cycle.totalEggs ?? cycle.eggsLaid ?? '—'}
              </span>
            </div>
            <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] p-2.5 text-center">
              <span className="text-[11px] text-stone-500 block">Hatched</span>
              <span className="font-sora text-lg font-extrabold text-[#15803D]">
                {cycle.hatchedCount ?? 0}
              </span>
            </div>
            <div className="rounded-xl bg-stone-50 border border-stone-200 p-2.5 text-center">
              <span className="text-[11px] text-stone-500 block">Not Hatched</span>
              <span className="font-sora text-lg font-extrabold text-stone-800">
                {cycle.notHatchedCount ?? 0}
              </span>
            </div>
            <div className="rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] p-2.5 text-center">
              <span className="text-[11px] text-stone-500 block">Hatch Rate</span>
              <span className="font-sora text-lg font-extrabold text-[#15803D]">
                {cycle.hatchRatePercent !== null ? `${cycle.hatchRatePercent}%` : '—'}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200/80 p-3 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-stone-500">Breeding Date</span>
              <span className="font-semibold text-stone-800 inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#15803D]" />
                {cycle.breedingDate}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-stone-500">Date Completed</span>
              <span className="font-semibold text-stone-800">
                {cycle.dateCompleted ?? cycle.actualHatchDate ?? '—'}
              </span>
            </div>
            {cycle.incubationNotes && (
              <p className="text-[11px] text-stone-600 pt-1 border-t border-stone-100">
                {cycle.incubationNotes}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                <Egg className="w-3.5 h-3.5 text-[#15803D]" />
                <span>Registered Hatchlings ({cycle.registeredHatchlingIds.length})</span>
              </span>
              {remainingHatchlings > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onOpenRegisterHatchlings(cycle)
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-[11px] font-semibold"
                >
                  Register ({remainingHatchlings} left)
                </button>
              )}
            </div>

            {cycle.registeredHatchlingIds.length === 0 ? (
              <p className="text-xs text-stone-500">
                No individual hatchling records registered yet for this clutch.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {cycle.registeredHatchlingIds.map((hid) => (
                  <Link
                    key={hid}
                    to={`/admin/animals/${encodeURIComponent(hid)}`}
                    className="px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] hover:bg-[#DCFCE7] text-xs font-bold"
                  >
                    {hid}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-stone-100 bg-stone-50/50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
