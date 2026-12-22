import type { SpeciesCareTemplate } from './animal'
import type { ObservationReport } from './veterinary'

export type KeeperTaskCategory =
  | 'Feeding'
  | 'Supplement'
  | 'Care'
  | 'Disinfection'
  | 'Measurement'

export type KeeperTaskStatus = 'Pending' | 'Completed' | 'Overdue'

export interface KeeperProfile {
  id: string
  name: string
  email: string
  role: 'Keeper'
  shift: string
  assignedFacilityIds: string[]
  assignedEnclosureIds: string[]
}

export interface KeeperTaskRecord {
  taskKey: string
  enclosureId: string
  enclosureName: string
  facilityId: string
  facilityName: string
  speciesId: string
  speciesName: string
  category: KeeperTaskCategory
  title: string
  subtitle: string
  ageGroup: 'Young' | 'Adult' | 'All Ages'
  animalCount: number
  animalIds: string[]
  scheduleLabel: string
  dueTime: string
  status: KeeperTaskStatus
  completedBy: string | null
  completedAt: string | null
  itemName?: string
  templateQuantity?: string
  inventoryItemId?: string | null
}

export interface KeeperEnclosureGroupTasks {
  enclosureId: string
  enclosureName: string
  facilityName: string
  enclosureImage: string
  speciesNames: string[]
  totalAnimals: number
  completedCount: number
  totalCount: number
  tasks: KeeperTaskRecord[]
}

export interface KeeperTasksSnapshot {
  date: string
  keeperName: string
  summary: {
    total: number
    pending: number
    completed: number
    overdue: number
  }
  enclosureGroups: KeeperEnclosureGroupTasks[]
  allTasks: KeeperTaskRecord[]
}

export interface KeeperBreedingChecklistItem {
  id: string
  label: string
  category: 'Habitat' | 'Climate' | 'Nutrition' | 'Observation'
  completed: boolean
  completedBy: string | null
  completedAt: string | null
}

export interface KeeperBreedingConcernEntry {
  id: string
  pairId: string
  concern: string
  priority: 'High' | 'Medium' | 'Normal'
  reportedBy: string
  reportedAt: string
  observationReportId: string | null
}

export interface KeeperBreedingPreparationItem {
  pairId: string
  pairCode: string
  species: string
  enclosureId: string
  enclosureName: string
  facilityName: string
  maleId: string
  maleName: string
  maleImage: string
  femaleId: string
  femaleName: string
  femaleImage: string
  adminStatus: string
  readiness: string
  stage: string
  targetDate: string
  summary: string
  approvedBy: string
  temperatureRange: string
  humidityRange: string
  checklist: KeeperBreedingChecklistItem[]
  concerns: KeeperBreedingConcernEntry[]
}

export interface EnclosureConditionLogEntry {
  id: string
  enclosureId: string
  temperatureC: number
  humidityPct: number
  tempWithinRange: boolean
  humidityWithinRange: boolean
  overallStatus: 'Within Range' | 'Out of Range'
  recordedBy: string
  recordedAt: string
  notes?: string
}

export interface KeeperEnclosureSummary {
  id: string
  facilityId: string
  facilityName: string
  name: string
  enclosureType: string
  capacity: number
  assignedCount: number
  operationalStatus: string
  condition: 'Good' | 'Needs Attention' | 'Critical'
  image: string
  speciesNames: string[]
  targetTempMin: number
  targetTempMax: number
  targetTempLabel: string
  targetHumidityMin: number
  targetHumidityMax: number
  targetHumidityLabel: string
  latestReading: EnclosureConditionLogEntry | null
  recentReadings: EnclosureConditionLogEntry[]
  animals: Array<{
    id: string
    name: string
    species: string
    lifeStage: string
    healthStatus: string
    image: string
  }>
}

export type StockStatus = 'In Stock' | 'Low' | 'Critical'

export interface FacilityInventoryRecord {
  id: string
  name: string
  category: 'Feed' | 'Supplement' | 'Medicine' | 'Supplies'
  quantityAvailable: number
  reorderThreshold: number
  unit: string
  facility: string
  status: StockStatus
  lastUpdatedAt: string
  lastUpdatedBy: string
}

export interface InventoryUsageLogEntry {
  id: string
  itemId: string
  itemName: string
  category: FacilityInventoryRecord['category']
  quantityUsed: number
  unit: string
  remainingAfter: number
  enclosureId: string | null
  usedBy: string
  usedAt: string
  notes?: string
}

export interface KeeperInventoryPayload {
  items: FacilityInventoryRecord[]
  usageHistory: InventoryUsageLogEntry[]
}

export interface KeeperAnimalView {
  id: string
  name: string
  species: string
  scientificName: string
  ageGroup: 'Young' | 'Adult'
  lifeStage: string
  sex: string
  morph: string
  enclosureId: string | null
  enclosureName: string | null
  facilityName: string | null
  healthStatus: string
  weightKg: number | null
  lengthCm: number | null
  image: string
  careTemplate: SpeciesCareTemplate | null
  activeMedicalSummary: Array<{
    id: string
    status: string
    priority: string
    reportedConcern: string
    diagnosis?: string
    attendingVet: string
    openedAt: string
  }>
  activeTreatments: Array<{
    id: string
    medication: string
    dosage: string
    frequency: string
    instructions: string
    endDate: string
  }>
  recentObservations: ObservationReport[]
}
