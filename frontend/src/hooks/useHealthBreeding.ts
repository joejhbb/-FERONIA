import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchHealthBreedingSnapshot } from '../services/healthBreedingService'
import type { HealthBreedingSnapshot, VetScheduleStatus } from '../types/healthBreeding'

export function useHealthBreeding() {
  const [snapshot, setSnapshot] = useState<HealthBreedingSnapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | 'Upcoming' | 'Due' | 'Overdue'>('All')
  const [dateSortOrder, setDateSortOrder] = useState<'asc' | 'desc'>('asc')

  const refresh = useCallback(async (): Promise<void> => {
    const attempt = async (retryCount: number): Promise<void> => {
      try {
        const data = await fetchHealthBreedingSnapshot()
        setSnapshot(data)
        setError(null)
        setLoading(false)
      } catch (err) {
        if (retryCount < 2) {
          setTimeout(() => {
            void attempt(retryCount + 1)
          }, 700)
          return
        }
        setError(
          err instanceof Error ? err.message : 'Unable to load Health & Breeding records.',
        )
        setLoading(false)
      }
    }
    await attempt(0)
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      void refresh()
    }, 0)
    return () => clearTimeout(timer)
  }, [refresh])

  const filteredSchedules = useMemo(() => {
    const all = snapshot?.schedules ?? []
    const q = search.trim().toLowerCase()

    const filtered = all.filter((sch) => {
      // Hide cancelled schedules unless searched specifically
      if (sch.status === 'Cancelled' && !q) return false

      if (statusFilter !== 'All' && sch.status !== statusFilter) {
        return false
      }

      if (!q) return true
      const haystack = [
        sch.id,
        sch.scheduleType,
        sch.animalSummaryLabel,
        sch.scheduledDate,
        sch.status,
        sch.remarks,
        ...sch.animals.map((a) => `${a.name} ${a.species} ${a.facilityName ?? ''} ${a.enclosureId ?? ''}`),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })

    if (dateSortOrder === 'asc') {
      return filtered
    }
    return [...filtered].reverse()
  }, [snapshot, search, statusFilter, dateSortOrder])

  const toggleDateSort = useCallback(() => {
    setDateSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
  }, [])

  const toggleStatusFilter = useCallback(
    (status: Extract<VetScheduleStatus, 'Upcoming' | 'Due' | 'Overdue'>) => {
      setStatusFilter((prev) => (prev === status ? 'All' : status))
    },
    [],
  )

  return {
    snapshot,
    loading,
    error,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    toggleStatusFilter,
    dateSortOrder,
    toggleDateSort,
    filteredSchedules,
    refresh,
  }
}
