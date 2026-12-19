import type {
  AnimalMovementRecord,
  FacilityAnimalRecord,
  MoveAnimalPayload,
  MoveAnimalsPayload,
} from '../types/animal'
import type { EnrichedEnclosure } from '../types/enclosure'
import { isAnimalCompatibleWithEnclosure } from './animalAssignmentService'

const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || ''

export function getEligibleTransferEnclosures(
  enclosures: EnrichedEnclosure[],
  options: {
    selectedFacilityId: string
    currentEnclosureId: string
    selectedAnimals: FacilityAnimalRecord[]
  },
): EnrichedEnclosure[] {
  const { selectedFacilityId, currentEnclosureId, selectedAnimals } = options
  if (!selectedFacilityId) return []

  const requiredSlots = Math.max(1, selectedAnimals.length)
  return enclosures.filter((enc) => {
    if (enc.facilityId !== selectedFacilityId) return false
    if (enc.id === currentEnclosureId) return false
    if (enc.operationalStatus !== 'Active') return false
    if (enc.availableSlots < requiredSlots) return false
    if (selectedAnimals.length === 0) return true
    return selectedAnimals.every((animal) => isAnimalCompatibleWithEnclosure(animal, enc))
  })
}

export function validateAnimalMovement(
  animal: FacilityAnimalRecord,
  destination: EnrichedEnclosure,
): string | null {
  if (animal.archived) {
    return 'Archived animals cannot be moved.'
  }
  if (!animal.enclosureId) {
    return 'Animal has no current enclosure. Assign it directly from Enclosure Quick View.'
  }
  if (animal.enclosureId === destination.id) {
    return 'Destination enclosure must be different from the current enclosure.'
  }
  if (destination.operationalStatus !== 'Active') {
    return `${destination.id} (${destination.name}) is ${destination.operationalStatus} and unavailable for transfers.`
  }
  if (!isAnimalCompatibleWithEnclosure(animal, destination)) {
    return `${animal.species} is not compatible with ${destination.name} (${destination.compatibleSpecies.join(', ')}).`
  }
  if (destination.availableSlots <= 0) {
    return `${destination.id} (${destination.name}) is at full capacity (${destination.assignedCount}/${destination.capacity}).`
  }
  return null
}

export async function fetchAnimalMovements(): Promise<AnimalMovementRecord[]> {
  const response = await fetch(`${API_BASE_URL}/api/animals/movements`)
  if (!response.ok) {
    throw new Error(`Failed to load movement history (${response.status})`)
  }
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    throw new Error('Server returned a non-JSON response.')
  }
  const data = (await response.json()) as AnimalMovementRecord[]
  if (!Array.isArray(data)) {
    throw new Error('Unexpected movement history payload format.')
  }
  return data
}

export async function moveAnimalBetweenEnclosures(
  payload: MoveAnimalPayload,
): Promise<{ ok: boolean; movement: AnimalMovementRecord }> {
  const response = await fetch(`${API_BASE_URL}/api/animals/move`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-feronia-role': 'Admin' },
    body: JSON.stringify(payload),
  })
  const data = (await response.json().catch(() => ({}))) as {
    ok: boolean
    movement: AnimalMovementRecord
    error?: string
  }
  if (!response.ok) {
    throw new Error(data?.error || `Failed to move animal (${response.status})`)
  }
  return data
}

export async function moveAnimalsBetweenEnclosures(
  payload: MoveAnimalsPayload,
): Promise<{ ok: boolean; movements: AnimalMovementRecord[] }> {
  const response = await fetch(`${API_BASE_URL}/api/animals/move`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-feronia-role': 'Admin' },
    body: JSON.stringify(payload),
  })
  const data = (await response.json().catch(() => ({}))) as {
    ok: boolean
    movements: AnimalMovementRecord[]
    error?: string
  }
  if (!response.ok) {
    throw new Error(data?.error || `Failed to transfer animals (${response.status})`)
  }
  return data
}
