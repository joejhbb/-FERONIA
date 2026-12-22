import type {
  EnclosureConditionLogEntry,
  FacilityInventoryRecord,
  InventoryUsageLogEntry,
  KeeperAnimalView,
  KeeperBreedingConcernEntry,
  KeeperBreedingPreparationItem,
  KeeperEnclosureSummary,
  KeeperInventoryPayload,
  KeeperProfile,
  KeeperTaskRecord,
  KeeperTasksSnapshot,
} from '../types/keeper'
import type { ObservationReport } from '../types/veterinary'

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || ''

const KEEPER_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
  'x-feronia-role': 'Keeper',
  'x-feronia-user': 'Keeper Alex',
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    ...init,
    headers: {
      ...KEEPER_HEADERS,
      ...(init?.headers ?? {}),
    },
  })
  const data = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`)
  }
  return data
}

export function fetchKeeperProfile(): Promise<KeeperProfile> {
  return requestJson<KeeperProfile>('/api/keeper/profile')
}

export function fetchKeeperTasks(): Promise<KeeperTasksSnapshot> {
  return requestJson<KeeperTasksSnapshot>('/api/keeper/tasks')
}

export function completeKeeperTask(taskKey: string): Promise<{ ok: true; task: KeeperTaskRecord }> {
  return requestJson<{ ok: true; task: KeeperTaskRecord }>('/api/keeper/tasks/complete', {
    method: 'POST',
    body: JSON.stringify({ taskKey }),
  })
}

export function fetchKeeperBreedingPreparations(): Promise<KeeperBreedingPreparationItem[]> {
  return requestJson<KeeperBreedingPreparationItem[]>('/api/keeper/breeding-preparations')
}

export function toggleKeeperBreedingChecklist(
  pairId: string,
  itemId: string,
  completed: boolean,
): Promise<{ ok: true; preparation: KeeperBreedingPreparationItem }> {
  return requestJson<{ ok: true; preparation: KeeperBreedingPreparationItem }>(
    `/api/keeper/breeding-preparations/${encodeURIComponent(pairId)}/checklist/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ completed }),
    },
  )
}

export function submitKeeperBreedingObservation(
  pairId: string,
  payload: { concern: string; priority: 'High' | 'Medium' | 'Normal' },
): Promise<{ ok: true; entry: KeeperBreedingConcernEntry; observationReport: ObservationReport }> {
  return requestJson<{
    ok: true
    entry: KeeperBreedingConcernEntry
    observationReport: ObservationReport
  }>(`/api/keeper/breeding-preparations/${encodeURIComponent(pairId)}/observations`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchKeeperEnclosures(): Promise<KeeperEnclosureSummary[]> {
  return requestJson<KeeperEnclosureSummary[]>('/api/keeper/enclosures')
}

export function recordEnclosureCondition(
  enclosureId: string,
  payload: { temperatureC: number; humidityPct: number; notes?: string },
): Promise<{ ok: true; log: EnclosureConditionLogEntry; enclosure: KeeperEnclosureSummary }> {
  return requestJson<{
    ok: true
    log: EnclosureConditionLogEntry
    enclosure: KeeperEnclosureSummary
  }>(`/api/keeper/enclosures/${encodeURIComponent(enclosureId)}/conditions`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function reportEnclosureMaintenance(
  enclosureId: string,
  issue: string,
): Promise<{ ok: true; inspectionId: string }> {
  return requestJson<{ ok: true; inspectionId: string }>(
    `/api/keeper/enclosures/${encodeURIComponent(enclosureId)}/maintenance`,
    {
      method: 'POST',
      body: JSON.stringify({ issue }),
    },
  )
}

export function fetchKeeperInventory(): Promise<KeeperInventoryPayload> {
  return requestJson<KeeperInventoryPayload>('/api/keeper/inventory')
}

export function recordInventoryUsage(
  itemId: string,
  payload: { quantityUsed: number; enclosureId?: string | null; notes?: string },
): Promise<{ ok: true; item: FacilityInventoryRecord; usage: InventoryUsageLogEntry }> {
  return requestJson<{ ok: true; item: FacilityInventoryRecord; usage: InventoryUsageLogEntry }>(
    `/api/keeper/inventory/${encodeURIComponent(itemId)}/usage`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  )
}

export function fetchKeeperAnimals(): Promise<KeeperAnimalView[]> {
  return requestJson<KeeperAnimalView[]>('/api/keeper/animals')
}

export function submitAnimalObservation(payload: {
  animalId: string
  concern: string
  priority: 'High' | 'Medium' | 'Normal'
}): Promise<{ ok: true; report: ObservationReport }> {
  return requestJson<{ ok: true; report: ObservationReport }>('/api/keeper/observations', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
