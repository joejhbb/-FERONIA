import type {
  CreateEnclosurePayload,
  CreateInspectionPayload,
  EnrichedEnclosure,
  InspectionRecord,
  UpdateEnclosureConditionPayload,
  UpdateEnclosurePayload,
} from '../types/enclosure'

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

export async function fetchAllEnclosures(facilityId?: string): Promise<EnrichedEnclosure[]> {
  const query = facilityId ? `?facilityId=${encodeURIComponent(facilityId)}` : ''
  const data = await requestJson<EnrichedEnclosure[]>(`${API_BASE_URL}/api/enclosures${query}`)
  if (!Array.isArray(data)) {
    throw new Error('Unexpected enclosures payload format.')
  }
  return data
}

export function generateNextEnclosureCode(existingEnclosures: EnrichedEnclosure[]): string {
  const maxNum = existingEnclosures.reduce((max, enc) => {
    const match = enc.id.match(/(\d+)$/)
    const parsed = match ? Number(match[1]) : 0
    return Math.max(max, Number.isFinite(parsed) ? parsed : 0)
  }, 0)
  return `ENC-${String(maxNum + 1).padStart(3, '0')}`
}

export async function createEnclosure(
  payload: CreateEnclosurePayload,
): Promise<{ ok: boolean; enclosure: EnrichedEnclosure }> {
  return requestJson<{ ok: boolean; enclosure: EnrichedEnclosure }>(
    `${API_BASE_URL}/api/enclosures`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-feronia-role': 'Admin' },
      body: JSON.stringify(payload),
    },
  )
}

export function validateEnclosureEdit(
  currentOccupancy: number,
  updates: UpdateEnclosurePayload,
): string | null {
  if (updates.name !== undefined && !updates.name.trim()) {
    return 'Enclosure name is required.'
  }
  if (updates.capacity !== undefined) {
    if (!Number.isFinite(updates.capacity) || updates.capacity < 1) {
      return 'Capacity limit must be at least 1.'
    }
    if (updates.capacity < currentOccupancy) {
      return `Capacity limit cannot be less than current occupancy (${currentOccupancy} animals).`
    }
  }
  if (updates.compatibleSpecies && updates.compatibleSpecies.length === 0) {
    return 'Specify at least one compatible species.'
  }
  return null
}

export async function updateEnclosure(
  enclosureId: string,
  payload: UpdateEnclosurePayload,
): Promise<{ ok: boolean; enclosure: EnrichedEnclosure }> {
  return requestJson<{ ok: boolean; enclosure: EnrichedEnclosure }>(
    `${API_BASE_URL}/api/enclosures/${encodeURIComponent(enclosureId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-feronia-role': 'Admin' },
      body: JSON.stringify(payload),
    },
  )
}

export async function updateEnclosureStatus(
  enclosureId: string,
  payload: UpdateEnclosureConditionPayload,
): Promise<{ ok: boolean; enclosure: EnrichedEnclosure }> {
  return requestJson<{ ok: boolean; enclosure: EnrichedEnclosure }>(
    `${API_BASE_URL}/api/enclosures/${encodeURIComponent(enclosureId)}/status`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-feronia-role': 'Admin' },
      body: JSON.stringify(payload),
    },
  )
}

export async function fetchInspectionRecords(enclosureId: string): Promise<InspectionRecord[]> {
  const data = await requestJson<InspectionRecord[]>(
    `${API_BASE_URL}/api/enclosures/${encodeURIComponent(enclosureId)}/inspections`,
  )
  if (!Array.isArray(data)) {
    throw new Error('Unexpected inspection records format.')
  }
  return data
}

export async function createInspectionRecord(
  enclosureId: string,
  payload: CreateInspectionPayload,
): Promise<{ ok: boolean; inspection: InspectionRecord }> {
  return requestJson<{ ok: boolean; inspection: InspectionRecord }>(
    `${API_BASE_URL}/api/enclosures/${encodeURIComponent(enclosureId)}/inspections`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-feronia-role': 'Admin' },
      body: JSON.stringify(payload),
    },
  )
}
