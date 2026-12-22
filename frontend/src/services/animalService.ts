import type {
  AddSpeciesPayload,
  AdminAnimalRecord,
  AnimalMovementRecord,
  BatchRegisterAnimalsPayload,
  InventoryItemRecord,
  SpeciesRecord,
  UpdateAdminAnimalPayload,
} from '../types/animal'
import type {
  ExaminationRecord,
  MedicalCase,
  ObservationReport,
  TreatmentRecord,
} from '../types/veterinary'

const ADMIN_HEADERS = {
  'Content-Type': 'application/json',
  'x-feronia-role': 'Admin',
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  const contentType = res.headers.get('content-type') || ''
  const isJson = contentType.includes('application/json')

  if (!isJson) {
    if (!res.ok) {
      throw new Error(`Request failed (${res.status})`)
    }
    throw new Error('Server returned an unexpected non-JSON response. Retrying shortly.')
  }

  const data = await res.json()
  if (!res.ok) {
    const errMsg =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : `Request failed (${res.status})`
    throw new Error(errMsg)
  }
  return data as T
}

export async function fetchAdminAnimals(): Promise<AdminAnimalRecord[]> {
  const data = await requestJson<AdminAnimalRecord[]>('/api/admin/animals')
  return Array.isArray(data) ? data : []
}

export async function fetchAdminAnimalById(animalId: string): Promise<{
  animal: AdminAnimalRecord
  movements: AnimalMovementRecord[]
}> {
  const data = await requestJson<{
    animal: AdminAnimalRecord
    movements: AnimalMovementRecord[]
  }>(`/api/admin/animals/${encodeURIComponent(animalId)}`)
  return {
    animal: data.animal,
    movements: Array.isArray(data.movements) ? data.movements : [],
  }
}

export interface AnimalMedicalSummary {
  cases: MedicalCase[]
  examinations: ExaminationRecord[]
  treatments: TreatmentRecord[]
  observations: ObservationReport[]
}

export async function fetchAnimalMedicalSummary(animalId: string): Promise<AnimalMedicalSummary> {
  const [cases, examinations, treatments, observations] = await Promise.all([
    requestJson<MedicalCase[]>('/api/vet/cases').catch(() => []),
    requestJson<ExaminationRecord[]>('/api/vet/examinations').catch(() => []),
    requestJson<TreatmentRecord[]>('/api/vet/treatments').catch(() => []),
    requestJson<ObservationReport[]>('/api/vet/observations').catch(() => []),
  ])

  const matchId = animalId.toUpperCase()
  return {
    cases: Array.isArray(cases) ? cases.filter((c) => c.animalId.toUpperCase() === matchId) : [],
    examinations: Array.isArray(examinations)
      ? examinations.filter((e) => e.animalId.toUpperCase() === matchId)
      : [],
    treatments: Array.isArray(treatments)
      ? treatments.filter((t) => t.animalId.toUpperCase() === matchId)
      : [],
    observations: Array.isArray(observations)
      ? observations.filter((o) => o.animalId.toUpperCase() === matchId)
      : [],
  }
}

export async function registerAnimalBatch(
  payload: BatchRegisterAnimalsPayload,
): Promise<{ ok: true; animals: AdminAnimalRecord[] }> {
  return requestJson<{ ok: true; animals: AdminAnimalRecord[] }>('/api/admin/animals/batch', {
    method: 'POST',
    headers: ADMIN_HEADERS,
    body: JSON.stringify(payload),
  })
}

export async function updateAdminAnimal(
  animalId: string,
  updates: UpdateAdminAnimalPayload,
): Promise<{ ok: true; animal: AdminAnimalRecord }> {
  return requestJson<{ ok: true; animal: AdminAnimalRecord }>(
    `/api/admin/animals/${encodeURIComponent(animalId)}`,
    {
      method: 'PATCH',
      headers: ADMIN_HEADERS,
      body: JSON.stringify(updates),
    },
  )
}

export async function fetchSpeciesDatabase(): Promise<SpeciesRecord[]> {
  const data = await requestJson<SpeciesRecord[]>('/api/species')
  return Array.isArray(data) ? data : []
}

export async function fetchInventoryItems(
  category?: 'Feed' | 'Supplement',
): Promise<InventoryItemRecord[]> {
  const qs = category ? `?category=${encodeURIComponent(category)}` : ''
  const data = await requestJson<InventoryItemRecord[]>(`/api/inventory${qs}`)
  return Array.isArray(data) ? data : []
}

export async function createSpecies(
  payload: AddSpeciesPayload,
): Promise<{ ok: true; species: SpeciesRecord }> {
  return requestJson<{ ok: true; species: SpeciesRecord }>('/api/species', {
    method: 'POST',
    headers: ADMIN_HEADERS,
    body: JSON.stringify(payload),
  })
}

export async function updateSpeciesCareTemplate(
  speciesId: string,
  payload: {
    taxonGroup?: SpeciesRecord['taxonGroup']
    defaultImage?: string
    bannerImage?: string
    careTemplate: NonNullable<SpeciesRecord['careTemplate']>
  },
): Promise<{ ok: true; species: SpeciesRecord }> {
  return requestJson<{ ok: true; species: SpeciesRecord }>(
    `/api/species/${encodeURIComponent(speciesId)}/care-template`,
    {
      method: 'PATCH',
      headers: ADMIN_HEADERS,
      body: JSON.stringify(payload),
    },
  )
}
