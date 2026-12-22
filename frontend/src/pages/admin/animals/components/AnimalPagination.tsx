import { ChevronLeft, ChevronRight } from 'lucide-react'

interface AnimalPaginationProps {
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
  onPageChange: (nextPage: number) => void
}

export default function AnimalPagination({
  page,
  pageSize,
  totalItems,
  totalPages,
  onPageChange,
}: AnimalPaginationProps) {
  if (totalItems === 0) return null

  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, totalItems)

  const getPageNumbers = (): Array<number | 'ellipsis'> => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, idx) => idx + 1)
    }
    const items: Array<number | 'ellipsis'> = [1]
    if (page > 3) items.push('ellipsis')
    const startWindow = Math.max(2, page - 1)
    const endWindow = Math.min(totalPages - 1, page + 1)
    for (let p = startWindow; p <= endWindow; p += 1) {
      items.push(p)
    }
    if (page < totalPages - 2) items.push('ellipsis')
    items.push(totalPages)
    return items
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-stone-100 bg-white">
      <p className="text-xs text-[#1E3A8A]/85 font-semibold tabular-nums">
        Showing {start} – {end} of {totalItems}
      </p>

      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Previous page"
            className="w-8 h-8 rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {getPageNumbers().map((item, idx) =>
            item === 'ellipsis' ? (
              <span key={`ellipsis-${idx}`} className="px-1.5 text-xs font-semibold text-stone-400">
                •••
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                aria-current={item === page ? 'page' : undefined}
                className={`min-w-8 h-8 px-2 rounded-lg text-xs font-bold tabular-nums transition-colors ${
                  item === page
                    ? 'bg-[#15803D] text-white shadow-2xs'
                    : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                }`}
              >
                {item}
              </button>
            ),
          )}

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
            className="w-8 h-8 rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  )
}
