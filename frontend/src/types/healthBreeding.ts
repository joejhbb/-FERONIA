import type {
  FollowUpRequestRecord,
  ObservationReport,
  RescheduleRequestRecord,
} from './veterinary'

export type VetScheduleType = 'Routine' | 'Urgent'
export type VetScheduleStatus = 'Upcoming' | 'Due' | 'Overdue' | 'Completed' | 'Cancelled'

export interface ScheduledAnimalLink {
  id: string
  name: string
  species: string
  image: string
  enclosureId: string | null
  facilityName: string | null
  examinationId: string | null
  examinationStatus: string
  caseId: string | null
}

export interface EnrichedVetSchedule {
  id: string
  scheduleType: VetScheduleType
  animalIds: string[]
  animalSummaryLabel: string
  animals: ScheduledAnimalLink[]
  scheduledDate: string
  scheduledTime: string
  remarks: string
  status: VetScheduleStatus
  examinationIds: string[]
  caseIds: string[]
  urgentRequestId: string | null
  createdAt: string
  createdBy: string
}

export interface UrgentVetRequestRecord {
  id: string
  scheduleId: string
  animalIds: string[]
  examinationIds: string[]
  caseIds: string[]
  requestedDate: string
  requestedTime: string
  remarks: string
  priority: 'High'
  triageStatus: 'Pending Vet Triage' | 'In Clinical Review' | 'Resolved'
  createdAt: string
}

export interface EnrichedObservation extends ObservationReport {
  displayPriority: 'High' | 'Medium' | 'Low'
  animalName: string
  species: string
  image: string
}

export interface EnrichedFollowUpRequest extends FollowUpRequestRecord {
  animalName: string
  species: string
  image: string
}

export interface EnrichedRescheduleRequest extends RescheduleRequestRecord {
  animalName: string
  species: string
  image: string
}

export type ReadinessStatus =
  | 'Potentially Ready'
  | 'Pending Review'
  | 'Not Ready'
  | 'Insufficient Data'

export type PairOperationalStatus = 'Active' | 'For Setup' | 'Completed'

export type ReadinessCriterionKey =
  | 'ageMaturity'
  | 'weightSize'
  | 'sex'
  | 'healthStatus'
  | 'bodyCondition'
  | 'breedingSeason'
  | 'previousBreeding'
  | 'lineage'
  | 'pairCompatibility'

export type ReadinessCriterionState = 'Verified' | 'Pending' | 'Failed' | 'Unknown'

export interface ReadinessCriterion {
  key: ReadinessCriterionKey
  label: string
  state: ReadinessCriterionState
  detail: string
}

export interface BreedingPairRecord {
  id: string
  pairCode: string
  species: string
  femaleId: string
  femaleName: string
  femaleImage: string
  maleId: string
  maleName: string
  maleImage: string
  enclosureId: string
  enclosureName: string
  facilityId: string
  facilityName: string
  readiness: ReadinessStatus
  status: PairOperationalStatus
  readinessCriteria: ReadinessCriterion[]
  stage: 'Courtship' | 'Incubation' | 'Hatching Watch' | 'Post-Natal Care'
  targetDate: string
  summary: string
  assessedBy?: string
  assessedAt?: string
  updatedAt: string
}

export type BreedingCycleStage = 'Breeding' | 'Eggs' | 'Incubation' | 'Hatch'

export interface BreedingCycleRecord {
  id: string
  pairId: string
  pairCode: string
  species: string
  maleId: string
  femaleId: string
  enclosureId: string
  cycleName: string
  lifecycleStatus: 'Active' | 'Completed'
  stage: BreedingCycleStage
  progressPercent: number
  breedingDate: string
  breedingObservations: string
  eggsLaid: number | null
  litterCount: number | null
  fertileEggs: number | null
  slugs: number | null
  incubationStartDate: string | null
  incubationPeriodDays: number | null
  expectedHatchDate: string | null
  incubationNotes: string
  totalEggs: number | null
  hatchedCount: number | null
  notHatchedCount: number | null
  infertileSlugs: number | null
  hatchRatePercent: number | null
  actualHatchDate: string | null
  outcome: 'Ongoing' | 'Completed'
  dateCompleted: string | null
  registeredHatchlingIds: string[]
  updatedAt: string
}

export interface BreedingForecastSummary {
  isEstimateOnly: true
  expectedHatchingsCount: number
  estimatedExpectedOffspring: number
  supplyForecastSummary: string
  supplyItems: Array<{
    item: string
    estimatedQuantity: string
    purpose: string
  }>
  nearestUpcomingHatch: {
    cycleId: string
    pairCode: string
    species: string
    expectedHatchDate: string
  } | null
}

export interface SelectableScheduleAnimal {
  id: string
  name: string
  species: string
  sex: string
  facilityId: string | null
  facilityName: string | null
  enclosureId: string | null
  enclosureName: string | null
  image: string
  healthStatus: string
}

export interface HealthBreedingSnapshot {
  schedules: EnrichedVetSchedule[]
  summary: {
    upcoming: number
    due: number
    overdue: number
  }
  urgentRequests: UrgentVetRequestRecord[]
  observations: EnrichedObservation[]
  followUpRequests: EnrichedFollowUpRequest[]
  rescheduleRequests: EnrichedRescheduleRequest[]
  breedingPairs: BreedingPairRecord[]
  breedingCycles: BreedingCycleRecord[]
  breedingForecast: BreedingForecastSummary
  selectableAnimals: SelectableScheduleAnimal[]
  facilities: Array<{ id: string; name: string }>
  enclosures: Array<{ id: string; name: string; facilityId: string }>
  speciesOptions: string[]
}

export interface CreateVetSchedulePayload {
  animalIds: string[]
  scheduledDate: string
  scheduledTime: string
  scheduleType: VetScheduleType
  remarks?: string
}

export interface CreateBreedingPairPayload {
  species: string
  femaleId: string
  maleId: string
  enclosureId?: string
  summary?: string
}

export interface AssessReadinessPayload {
  criteria: Array<{
    key: ReadinessCriterionKey
    state: ReadinessCriterionState
    detail?: string
  }>
  assessedBy?: string
}

export interface StartBreedingCyclePayload {
  pairId: string
  cycleName: string
  breedingDate: string
  observations?: string
}

export interface UpdateBreedingCyclePayload {
  stage?: BreedingCycleStage
  breedingDate?: string
  breedingObservations?: string
  eggsLaid?: number | null
  litterCount?: number | null
  fertileEggs?: number | null
  slugs?: number | null
  incubationStartDate?: string | null
  incubationPeriodDays?: number | null
  expectedHatchDate?: string | null
  incubationNotes?: string
  totalEggs?: number | null
  hatchedCount?: number | null
  notHatchedCount?: number | null
  infertileSlugs?: number | null
  actualHatchDate?: string | null
}

export interface RegisterCycleHatchlingsPayload {
  hatchDate?: string
  enclosureId?: string | null
  entries: Array<{
    name?: string
    sex?: 'Male' | 'Female' | 'Unknown'
    morph?: string
    weightKg?: number | null
    lengthCm?: number | null
  }>
}
