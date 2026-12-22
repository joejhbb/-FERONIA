import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchAdminAnimals, fetchSpeciesDatabase } from '../services/animalService'
import { fetchAllEnclosures } from '../services/enclosureService'
import { fetchFacilities } from '../services/facilityService'
import type {
  AdminAnimalRecord,
  AnimalFilterState,
  AnimalSortField,
  SortDirection,
  SpeciesRecord,
} from '../types/animal'
import type { EnrichedEnclosure } from '../types/enclosure'
import type { FacilityRecord } from '../types/facility'

const DEFAULT_PAGE_SIZE = 6

export function useAdminAnimals() {
  const [animals, setAnimals] = useState<AdminAnimalRecord[]>([])
  const [speciesList, setSpeciesList] = useState<SpeciesRecord[]>([])
  const [facilities, setFacilities] = useState<FacilityRecord[]>([])
  const [enclosures, setEnclosures] = useState<EnrichedEnclosure[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [filters, setFilters] = useState<AnimalFilterState>({
    search: '',
    facility: 'All',
    enclosure: 'All',
    species: 'All',
    sex: 'All',
    status: 'All',
    healthStatus: 'All',
  })
  const [sortField, setSortField] = useState<AnimalSortField>('id')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [page, setPage] = useState(1)

  const loadAll = useCallback(async (): Promise<void> => {
    setLoading(true)
    const attempt = async (retryCount: number): Promise<void> => {
      try {
        const [animalsData, speciesData, facilitiesData, enclosuresData] = await Promise.all([
          fetchAdminAnimals(),
          fetchSpeciesDatabase(),
          fetchFacilities(),
          fetchAllEnclosures(),
        ])
        setAnimals(animalsData)
        setSpeciesList(speciesData)
        setFacilities(facilitiesData)
        setEnclosures(enclosuresData)
        setError(null)
        setLoading(false)
      } catch (err) {
        if (retryCount < 2) {
          setTimeout(() => {
            void attempt(retryCount + 1)
          }, 700)
          return
        }
        setError(err instanceof Error ? err.message : 'Unable to load animal records.')
        setLoading(false)
      }
    }
    await attempt(0)
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAll()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadAll])

  const updateFilter = useCallback(
    <K extends keyof AnimalFilterState>(key: K, value: AnimalFilterState[K]) => {
      setFilters((prev) => {
        const next = { ...prev, [key]: value }
        if (key === 'facility') {
          next.enclosure = 'All'
        }
        return next
      })
      setPage(1)
    },
    [],
  )

  const resetFilters = useCallback(() => {
    setFilters({
      search: '',
      facility: 'All',
      enclosure: 'All',
      species: 'All',
      sex: 'All',
      status: 'All',
      healthStatus: 'All',
    })
    setPage(1)
  }, [])

  const toggleSort = useCallback(
    (field: AnimalSortField) => {
      if (sortField === field) {
        setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
      } else {
        setSortField(field)
        setSortDirection('asc')
      }
      setPage(1)
    },
    [sortField],
  )

  const summary = useMemo(() => {
    const activeNonArchived = animals.filter((a) => !a.archived)
    const assigned = activeNonArchived.filter((a) => a.assignmentStatus === 'Active').length
    const unassigned = activeNonArchived.filter((a) => a.assignmentStatus === 'Unassigned').length
    return {
      total: activeNonArchived.length,
      assigned,
      unassigned,
    }
  }, [animals])

  const speciesFilterOptions = useMemo(() => {
    const names = Array.from(new Set(animals.map((a) => a.species))).sort()
    return names
  }, [animals])

  const facilityFilterOptions = useMemo(() => {
    return facilities.map((f) => ({ id: f.id, name: f.name }))
  }, [facilities])

  const enclosureFilterOptions = useMemo(() => {
    const relevant =
      filters.facility !== 'All' && filters.facility !== 'Unassigned'
        ? enclosures.filter((e) => e.facilityId === filters.facility)
        : filters.facility === 'Unassigned'
          ? []
          : enclosures
    return relevant.map((e) => ({ id: e.id, name: e.name, facilityId: e.facilityId }))
  }, [enclosures, filters.facility])

  const filteredAnimals = useMemo(() => {
    const query = filters.search.trim().toLowerCase()
    const matched = animals.filter((animal) => {
      if (filters.status === 'All' && animal.archived) return false
      if (filters.status !== 'All' && animal.assignmentStatus !== filters.status) return false

      if (filters.facility !== 'All') {
        if (filters.facility === 'Unassigned') {
          if (animal.facilityId !== null) return false
        } else if (animal.facilityId !== filters.facility) {
          return false
        }
      }

      if (filters.enclosure !== 'All') {
        if (animal.enclosureId !== filters.enclosure) return false
      }

      if (filters.species !== 'All' && animal.species !== filters.species) {
        return false
      }

      if (filters.sex !== 'All' && animal.sex !== filters.sex) {
        return false
      }

      if (filters.healthStatus !== 'All') {
        const normalizedHealth = animal.healthStatus.toLowerCase()
        if (filters.healthStatus === 'Critical') {
          if (normalizedHealth !== 'critical' && normalizedHealth !== 'quarantine') return false
        } else if (normalizedHealth !== filters.healthStatus.toLowerCase()) {
          return false
        }
      }

      if (query) {
        const haystack = [
          animal.id,
          animal.name,
          animal.species,
          animal.scientificName,
          animal.morph,
          animal.healthStatus,
          animal.locationLabel ?? '',
          animal.enclosureId ?? '',
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(query)) return false
      }

      return true
    })

    const sorted = [...matched].sort((a, b) => {
      let cmp = 0
      if (sortField === 'id') {
        cmp = a.id.localeCompare(b.id, undefined, { numeric: true })
      } else if (sortField === 'name') {
        cmp = (a.name || a.species).localeCompare(b.name || b.species)
      } else if (sortField === 'species') {
        cmp = a.species.localeCompare(b.species)
      } else if (sortField === 'sex') {
        cmp = a.sex.localeCompare(b.sex)
      } else if (sortField === 'location') {
        cmp = (a.locationLabel ?? 'zzz').localeCompare(b.locationLabel ?? 'zzz')
      } else if (sortField === 'status') {
        cmp = a.assignmentStatus.localeCompare(b.assignmentStatus)
      } else if (sortField === 'healthStatus') {
        cmp = a.healthStatus.localeCompare(b.healthStatus)
      }
      return sortDirection === 'asc' ? cmp : -cmp
    })

    return sorted
  }, [animals, filters, sortField, sortDirection])

  const totalFiltered = filteredAnimals.length
  const totalPages = Math.max(1, Math.ceil(totalFiltered / DEFAULT_PAGE_SIZE))
  const safePage = Math.min(page, totalPages)

  const paginatedAnimals = useMemo(() => {
    const start = (safePage - 1) * DEFAULT_PAGE_SIZE
    return filteredAnimals.slice(start, start + DEFAULT_PAGE_SIZE)
  }, [filteredAnimals, safePage])

  return {
    animals,
    filteredAnimals,
    paginatedAnimals,
    speciesList,
    facilities,
    enclosures,
    loading,
    error,
    filters,
    sortField,
    sortDirection,
    page: safePage,
    pageSize: DEFAULT_PAGE_SIZE,
    totalFiltered,
    totalPages,
    summary,
    speciesFilterOptions,
    facilityFilterOptions,
    enclosureFilterOptions,
    setPage,
    updateFilter,
    resetFilters,
    toggleSort,
    refresh: loadAll,
  }
}
