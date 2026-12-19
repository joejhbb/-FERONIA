import type { FacilityAnimalRecord } from '../types/animal'
import type { EnrichedEnclosure, EnclosureRecord } from '../types/enclosure'

const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || ''

export async function fetchFacilityAnimals(): Promise<FacilityAnimalRecord[]> {
  const response = await fetch(`${API_BASE_URL}/api/facilities/animals`)
  if (!response.ok) {
    throw new Error(`Failed to fetch facility animals (${response.status})`)
  }
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    throw new Error('Server returned a non-JSON response.')
  }
  const data = (await response.json()) as FacilityAnimalRecord[]
  if (!Array.isArray(data)) {
    throw new Error('Unexpected facility animals payload format.')
  }
  return data
}

export function isAnimalCompatibleWithEnclosure(
  animal: FacilityAnimalRecord,
  enclosure: Pick<EnclosureRecord, 'compatibleSpecies'>,
): boolean {
  if (enclosure.compatibleSpecies.length === 0) return true
  const targets = enclosure.compatibleSpecies.map((s) => s.trim().toLowerCase()).filter(Boolean)
  if (targets.includes('all') || targets.includes('mixed')) return true

  const animalTerms = [
    animal.species.toLowerCase(),
    ...animal.speciesTags.map((t) => t.toLowerCase()),
  ]

  return targets.some((target) =>
    animalTerms.some((term) => term.includes(target) || target.includes(term)),
  )
}

export function getEligibleAnimalsForEnclosure(
  animals: FacilityAnimalRecord[],
  enclosure: EnrichedEnclosure,
): FacilityAnimalRecord[] {
  return animals.filter(
    (animal) =>
      !animal.archived &&
      animal.enclosureId === null &&
      isAnimalCompatibleWithEnclosure(animal, enclosure),
  )
}

export interface AssignmentValidationResult {
  valid: boolean
  selectedCount: number
  newOccupancy: number
  availableSlots: number
  error: string | null
}

export function validateAnimalAssignment(
  enclosure: EnrichedEnclosure,
  selectedAnimals: FacilityAnimalRecord[],
): AssignmentValidationResult {
  const selectedCount = selectedAnimals.length
  const newOccupancy = enclosure.assignedCount + selectedCount
  const availableSlots = enclosure.availableSlots

  if (selectedCount === 0) {
    return {
      valid: false,
      selectedCount: 0,
      newOccupancy,
      availableSlots,
      error: null,
    }
  }

  if (selectedCount > availableSlots) {
    return {
      valid: false,
      selectedCount,
      newOccupancy,
      availableSlots,
      error:
        availableSlots === 0
          ? 'Enclosure is at maximum capacity.'
          : `Selection exceeds remaining capacity (${availableSlots} slot${availableSlots === 1 ? '' : 's'} available).`,
    }
  }

  for (const animal of selectedAnimals) {
    if (animal.enclosureId === enclosure.id) {
      return {
        valid: false,
        selectedCount,
        newOccupancy,
        availableSlots,
        error: `${animal.id} (${animal.name}) is already assigned to this enclosure.`,
      }
    }
    if (!isAnimalCompatibleWithEnclosure(animal, enclosure)) {
      return {
        valid: false,
        selectedCount,
        newOccupancy,
        availableSlots,
        error: `${animal.species} (${animal.id}) is incompatible with ${enclosure.name}.`,
      }
    }
  }

  return {
    valid: true,
    selectedCount,
    newOccupancy,
    availableSlots,
    error: null,
  }
}

export async function assignAnimalsToEnclosure(
  enclosureId: string,
  animalIds: string[],
): Promise<{ ok: boolean; enclosure: EnrichedEnclosure; assignedIds: string[] }> {
  const response = await fetch(
    `${API_BASE_URL}/api/enclosures/${encodeURIComponent(enclosureId)}/assign`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-feronia-role': 'Admin',
      },
      body: JSON.stringify({ animalIds }),
    },
  )
  const payload = (await response.json().catch(() => ({}))) as {
    ok: boolean
    enclosure: EnrichedEnclosure
    assignedIds: string[]
    error?: string
  }
  if (!response.ok) {
    throw new Error(payload?.error || `Assignment failed (${response.status})`)
  }
  return payload
}

export async function unassignAnimalFromEnclosure(
  enclosureId: string,
  animalId: string,
): Promise<{ ok: boolean; enclosure: EnrichedEnclosure }> {
  const response = await fetch(
    `${API_BASE_URL}/api/enclosures/${encodeURIComponent(enclosureId)}/unassign`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-feronia-role': 'Admin',
      },
      body: JSON.stringify({ animalId }),
    },
  )
  const payload = (await response.json().catch(() => ({}))) as {
    ok: boolean
    enclosure: EnrichedEnclosure
    error?: string
  }
  if (!response.ok) {
    throw new Error(payload?.error || `Unable to remove animal (${response.status})`)
  }
  return payload
}
