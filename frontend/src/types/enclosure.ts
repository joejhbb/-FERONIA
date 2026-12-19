export type EnclosureOperationalStatus = 'Active' | 'Maintenance' | 'Inactive'
export type EnclosureCondition = 'Good' | 'Needs Attention' | 'Requires Repair'
export type EnclosureType =
  | 'Terrestrial'
  | 'Arboreal'
  | 'Aquatic'
  | 'Semi-Aquatic'
  | 'Aviary'
  | 'Mixed'

export interface EnclosureRecord {
  id: string
  facilityId: string
  name: string
  enclosureType: EnclosureType
  compatibleSpecies: string[]
  capacity: number
  environmentalRequirements: string
  operationalStatus: EnclosureOperationalStatus
  condition: EnclosureCondition
  lastInspectionDate: string
  nextInspectionDate: string
  image: string
}

export interface EnrichedEnclosure extends EnclosureRecord {
  facilityName: string
  assignedCount: number
  availableSlots: number
  occupancyPercent: number
  assignedAnimalIds: string[]
}

export interface InspectionRecord {
  id: string
  enclosureId: string
  inspectionDate: string
  condition: EnclosureCondition
  findings: string
  actionTaken: string
  inspectedBy: string
  nextInspectionDate?: string
}

export interface CreateEnclosurePayload {
  id?: string
  facilityId: string
  name: string
  enclosureType: EnclosureType
  compatibleSpecies: string[]
  capacity: number
  environmentalRequirements: string
  image?: string
}

export interface UpdateEnclosurePayload {
  name?: string
  enclosureType?: EnclosureType
  compatibleSpecies?: string[]
  capacity?: number
  environmentalRequirements?: string
  operationalStatus?: EnclosureOperationalStatus
  condition?: EnclosureCondition
  image?: string
}

export interface UpdateEnclosureConditionPayload {
  condition: EnclosureCondition
  operationalStatus?: EnclosureOperationalStatus
  notes?: string
  inspectedBy?: string
}

export interface CreateInspectionPayload {
  condition: EnclosureCondition
  findings: string
  actionTaken: string
  inspectedBy: string
  nextInspectionDate?: string
}
