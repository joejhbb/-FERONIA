import { Clock, Layers, PawPrint } from 'lucide-react'

interface AnimalSummaryCardsProps {
  total: number
  assigned: number
  unassigned: number
  activeStatus: string
  onSelectStatus: (status: 'All' | 'Active' | 'Unassigned') => void
}

export default function AnimalSummaryCards({
  total,
  assigned,
  unassigned,
  activeStatus,
  onSelectStatus,
}: AnimalSummaryCardsProps) {
  const cards: Array<{
    key: 'All' | 'Active' | 'Unassigned'
    label: string
    count: number
    tone: 'green' | 'amber'
  }> = [
    {
      key: 'All',
      label: 'Total',
      count: total,
      tone: 'green',
    },
    {
      key: 'Active',
      label: 'Assigned',
      count: assigned,
      tone: 'green',
    },
    {
      key: 'Unassigned',
      label: 'Unassigned',
      count: unassigned,
      tone: 'amber',
    },
  ]

  return (
    <section aria-label="Animal inventory summary" className="grid grid-cols-3 gap-2 sm:gap-3">
      {cards.map((card) => {
        const isSelected = activeStatus === card.key
        const isAmber = card.tone === 'amber'

        return (
          <button
            key={card.key}
            type="button"
            onClick={() =>
              onSelectStatus(activeStatus === card.key && card.key !== 'All' ? 'All' : card.key)
            }
            className={`group text-left rounded-2xl border transition-all duration-150 px-2.5 py-2 sm:px-3.5 sm:py-2.5 flex items-center gap-2 sm:gap-3 min-w-0 ${
              isAmber
                ? 'bg-[#FEF7E7] border-[#F6E6C4] hover:border-[#E5C68C]'
                : 'bg-[#EFFAF0] border-[#DCF0DF] hover:border-[#BBF7D0]'
            } ${
              isSelected
                ? isAmber
                  ? 'ring-2 ring-[#D97706]/30 shadow-xs'
                  : 'ring-2 ring-[#078B36]/25 shadow-xs'
                : 'shadow-2xs'
            }`}
          >
            <div
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shrink-0 ${
                isAmber
                  ? 'bg-[#FDECC4] text-[#D97706]'
                  : 'bg-[#DCFCE7] text-[#078B36]'
              }`}
            >
              {card.key === 'All' ? (
                <PawPrint className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              ) : card.key === 'Active' ? (
                <Layers className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              ) : (
                <Clock className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
              )}
            </div>

            <div className="min-w-0">
              <span className="block text-[10.5px] sm:text-xs font-semibold text-stone-600 leading-tight truncate">
                {card.label}
              </span>
              <span className="text-lg sm:text-2xl font-extrabold text-stone-900 tabular-nums leading-tight block mt-0.5">
                {card.count}
              </span>
            </div>
          </button>
        )
      })}
    </section>
  )
}
