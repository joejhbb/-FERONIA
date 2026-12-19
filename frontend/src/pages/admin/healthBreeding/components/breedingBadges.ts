import type {
  PairOperationalStatus,
  ReadinessCriterion,
  ReadinessCriterionKey,
  ReadinessStatus,
} from '../../../../types/healthBreeding'

export function evaluateReadinessLocal(criteria: ReadinessCriterion[]): ReadinessStatus {
  if (criteria.some((c) => c.state === 'Failed')) {
    return 'Not Ready'
  }
  const criticalKeys: ReadinessCriterionKey[] = ['sex', 'lineage', 'healthStatus']
  const hasUnknownCritical = criteria.some(
    (c) => criticalKeys.includes(c.key) && c.state === 'Unknown',
  )
  const unknownCount = criteria.filter((c) => c.state === 'Unknown').length
  if (hasUnknownCritical || unknownCount >= 2) {
    return 'Insufficient Data'
  }
  if (criteria.some((c) => c.state === 'Pending' || c.state === 'Unknown')) {
    return 'Pending Review'
  }
  return 'Potentially Ready'
}

export function getReadinessBadgeClass(readiness: ReadinessStatus): string {
  switch (readiness) {
    case 'Potentially Ready':
      return 'bg-[#DCFCE7] text-[#15803D]'
    case 'Pending Review':
      return 'bg-[#FCEFD2] text-[#A16207]'
    case 'Not Ready':
      return 'bg-[#FDE2E2] text-[#C81E1E]'
    default:
      return 'bg-stone-100 text-stone-700'
  }
}

export function getPairStatusBadgeClass(status: PairOperationalStatus): string {
  switch (status) {
    case 'Active':
      return 'bg-[#DCFCE7] text-[#15803D]'
    case 'For Setup':
      return 'bg-[#FCEFD2] text-[#A16207]'
    default:
      return 'bg-[#E6F0FB] text-[#1D4ED8]'
  }
}

export function formatBreedingDate(isoDate: string | null | undefined): string {
  if (!isoDate) return '—'
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
  if (Number.isNaN(date.getTime())) return isoDate
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function getTodayISO(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDaysISO(iso: string, days: number): string {
  const parts = iso.split('-').map(Number)
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso
  const d = new Date(parts[0], parts[1] - 1, parts[2])
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
