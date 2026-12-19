export type FacilityStatus = 'Active' | 'Maintenance'

export interface FacilityRecord {
  id: string
  name: string
  shortDescription: string
  address?: string
  image: string
  status: FacilityStatus
  createdAt: string
}

export interface EnrichedFacility extends FacilityRecord {
  totalAnimals: number
  totalEnclosures: number
  totalCapacity: number
  occupancyPercent: number
}

export interface CreateFacilityPayload {
  name: string
  shortDescription: string
  address?: string
  image?: string
  status?: FacilityStatus
}

export interface UpdateFacilityPayload {
  name?: string
  shortDescription?: string
  address?: string
  image?: string
  status?: FacilityStatus
}
