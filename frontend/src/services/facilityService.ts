import type {
  CreateFacilityPayload,
  EnrichedFacility,
  UpdateFacilityPayload,
} from '../types/facility'
import type { EnrichedEnclosure } from '../types/enclosure'

const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || ''

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, options)
  if (!response.ok) {
    const errPayload = (await response.json().catch(() => ({}))) as { error?: string }
    throw new Error(errPayload?.error || `Request failed (${response.status})`)
  }
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    throw new Error('Server returned a non-JSON response.')
  }
  return (await response.json()) as T
}

export async function fetchFacilities(): Promise<EnrichedFacility[]> {
  const data = await requestJson<EnrichedFacility[]>(`${API_BASE_URL}/api/facilities`)
  if (!Array.isArray(data)) {
    throw new Error('Unexpected facilities payload format.')
  }
  return data
}

export async function fetchFacilityById(facilityId: string): Promise<EnrichedFacility | null> {
  const all = await fetchFacilities()
  return all.find((f) => f.id === facilityId) ?? null
}

export async function fetchEnclosuresByFacility(facilityId: string): Promise<EnrichedEnclosure[]> {
  const data = await requestJson<EnrichedEnclosure[]>(
    `${API_BASE_URL}/api/facilities/${encodeURIComponent(facilityId)}/enclosures`,
  )
  if (!Array.isArray(data)) {
    throw new Error('Unexpected enclosures payload format.')
  }
  return data
}

export async function createFacility(
  payload: CreateFacilityPayload,
): Promise<{ ok: boolean; facility: EnrichedFacility }> {
  return requestJson<{ ok: boolean; facility: EnrichedFacility }>(
    `${API_BASE_URL}/api/facilities`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-feronia-role': 'Admin' },
      body: JSON.stringify(payload),
    },
  )
}

export async function updateFacility(
  facilityId: string,
  payload: UpdateFacilityPayload,
): Promise<{ ok: boolean; facility: EnrichedFacility }> {
  return requestJson<{ ok: boolean; facility: EnrichedFacility }>(
    `${API_BASE_URL}/api/facilities/${encodeURIComponent(facilityId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-feronia-role': 'Admin' },
      body: JSON.stringify(payload),
    },
  )
}
