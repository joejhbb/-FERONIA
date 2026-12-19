import type {
  AssessReadinessPayload,
  BreedingCycleRecord,
  BreedingPairRecord,
  CreateBreedingPairPayload,
  CreateVetSchedulePayload,
  EnrichedVetSchedule,
  HealthBreedingSnapshot,
  RegisterCycleHatchlingsPayload,
  StartBreedingCyclePayload,
  UpdateBreedingCyclePayload,
  UrgentVetRequestRecord,
} from '../types/healthBreeding'
import type { AdminAnimalRecord } from '../types/animal'

const ADMIN_HEADERS = {
  'Content-Type': 'application/json',
  'x-feronia-role': 'Admin',
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  const contentType = res.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    if (!res.ok) throw new Error(`Request failed (${res.status})`)
    throw new Error('Server returned an unexpected response.')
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

export async function fetchHealthBreedingSnapshot(): Promise<HealthBreedingSnapshot> {
  return requestJson<HealthBreedingSnapshot>('/api/admin/health-breeding')
}

export async function createVetSchedule(payload: CreateVetSchedulePayload): Promise<{
  ok: true
  schedule: EnrichedVetSchedule
  urgentRequest: UrgentVetRequestRecord | null
}> {
  return requestJson('/api/admin/health-breeding/schedules', {
    method: 'POST',
    headers: ADMIN_HEADERS,
    body: JSON.stringify(payload),
  })
}

export async function updateVetSchedule(
  scheduleId: string,
  updates: {
    scheduledDate?: string
    scheduledTime?: string
    remarks?: string
    statusOverride?: 'Active' | 'Completed' | 'Cancelled'
  },
): Promise<{ ok: true; schedule: EnrichedVetSchedule }> {
  return requestJson(`/api/admin/health-breeding/schedules/${encodeURIComponent(scheduleId)}`, {
    method: 'PATCH',
    headers: ADMIN_HEADERS,
    body: JSON.stringify(updates),
  })
}

export async function approveVetReschedule(
  requestId: string,
  confirmedDate: string,
  confirmedTime: string,
): Promise<{ ok: true }> {
  return requestJson(`/api/admin/reschedule-requests/${encodeURIComponent(requestId)}/approve`, {
    method: 'POST',
    headers: ADMIN_HEADERS,
    body: JSON.stringify({
      confirmedDate,
      confirmedTime,
      reviewedBy: 'Facility Admin',
    }),
  })
}

export async function scheduleVetFollowUp(
  requestId: string,
  dueDate: string,
  dueTime: string,
): Promise<{ ok: true }> {
  return requestJson(`/api/admin/follow-up-requests/${encodeURIComponent(requestId)}/schedule`, {
    method: 'POST',
    headers: ADMIN_HEADERS,
    body: JSON.stringify({
      dueDate,
      dueTime,
      scheduledBy: 'Facility Admin',
    }),
  })
}

export async function createBreedingPair(
  payload: CreateBreedingPairPayload,
): Promise<{ ok: true; pair: BreedingPairRecord }> {
  return requestJson('/api/admin/health-breeding/breeding', {
    method: 'POST',
    headers: ADMIN_HEADERS,
    body: JSON.stringify(payload),
  })
}

export async function updateBreedingPair(
  pairId: string,
  updates: {
    stage?: BreedingPairRecord['stage']
    status?: BreedingPairRecord['status']
    targetDate?: string
    summary?: string
  },
): Promise<{ ok: true; pair: BreedingPairRecord }> {
  return requestJson(`/api/admin/health-breeding/breeding/${encodeURIComponent(pairId)}`, {
    method: 'PATCH',
    headers: ADMIN_HEADERS,
    body: JSON.stringify(updates),
  })
}

export async function assessPairReadiness(
  pairId: string,
  payload: AssessReadinessPayload,
): Promise<{ ok: true; pair: BreedingPairRecord }> {
  return requestJson(`/api/admin/health-breeding/breeding/${encodeURIComponent(pairId)}/readiness`, {
    method: 'POST',
    headers: ADMIN_HEADERS,
    body: JSON.stringify(payload),
  })
}

export async function startBreedingCycle(
  payload: StartBreedingCyclePayload,
): Promise<{ ok: true; cycle: BreedingCycleRecord }> {
  return requestJson('/api/admin/health-breeding/cycles', {
    method: 'POST',
    headers: ADMIN_HEADERS,
    body: JSON.stringify(payload),
  })
}

export async function updateBreedingCycle(
  cycleId: string,
  payload: UpdateBreedingCyclePayload,
): Promise<{ ok: true; cycle: BreedingCycleRecord }> {
  return requestJson(`/api/admin/health-breeding/cycles/${encodeURIComponent(cycleId)}`, {
    method: 'PATCH',
    headers: ADMIN_HEADERS,
    body: JSON.stringify(payload),
  })
}

export async function completeBreedingCycle(
  cycleId: string,
): Promise<{ ok: true; cycle: BreedingCycleRecord }> {
  return requestJson(`/api/admin/health-breeding/cycles/${encodeURIComponent(cycleId)}/complete`, {
    method: 'POST',
    headers: ADMIN_HEADERS,
    body: JSON.stringify({}),
  })
}

export async function registerCycleHatchlings(
  cycleId: string,
  payload: RegisterCycleHatchlingsPayload,
): Promise<{ ok: true; cycle: BreedingCycleRecord; hatchlings: AdminAnimalRecord[] }> {
  return requestJson(`/api/admin/health-breeding/cycles/${encodeURIComponent(cycleId)}/hatchlings`, {
    method: 'POST',
    headers: ADMIN_HEADERS,
    body: JSON.stringify(payload),
  })
}
