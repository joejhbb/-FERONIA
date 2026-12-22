export interface FacilityAnimalRecord {
  id: string
  name: string
  species: string
  speciesTags: string[]
  sex: 'Male' | 'Female' | 'Unknown'
  lifeStage: 'Juvenile' | 'Subadult' | 'Adult'
  enclosureId: string | null
  status: string
  image: string
  archived?: boolean
}

export interface AnimalMovementRecord {
  id: string
  animalId: string
  animalName: string
  species: string
  fromFacilityId: string | null
  fromFacilityName: string
  fromEnclosureId: string | null
  fromEnclosureName: string
  toFacilityId: string
  toFacilityName: string
  toEnclosureId: string
  toEnclosureName: string
  movedAt: string
  movedBy: string
  reason: string
}

export interface MoveAnimalPayload {
  animalId: string
  destinationEnclosureId: string
  reason?: string
  movedBy?: string
}

export interface MoveAnimalsPayload {
  animalIds: string[]
  destinationEnclosureId: string
  reason?: string
  movedBy?: string
}

export type CareTaskFrequency = 'Daily' | 'Weekly' | 'Bi-weekly' | 'Monthly'

export interface InventoryItemRecord {
  id: string
  name: string
  category: 'Feed' | 'Supplement'
  defaultUnit: string
}

export interface SpeciesCareTask {
  id: string
  label: string
  frequency: CareTaskFrequency
}

export interface SpeciesEnclosureConditions {
  temperatureRange: string
  humidityRange: string
}

export interface SpeciesFeedingGuideRow {
  ageGroup: 'Young' | 'Adult'
  foodInventoryId: string
  foodName: string
  foodQuantity: string
  feedingDays: string
  supplementInventoryId: string | null
  supplementName: string
  supplementQuantity: string
  supplementDays: string
}

export interface SpeciesCareTemplate {
  careTasks: SpeciesCareTask[]
  enclosureConditions: SpeciesEnclosureConditions
  feedingGuide: [SpeciesFeedingGuideRow, SpeciesFeedingGuideRow]
}

export interface SpeciesRecord {
  id: string
  commonName: string
  scientificName: string
  idPrefix: string
  taxonGroup: 'Reptile' | 'Avian' | 'Mammal' | 'Amphibian'
  speciesTags: string[]
  defaultImage: string
  bannerImage?: string
  defaultMorphs: string[]
  careTemplate?: SpeciesCareTemplate
}

export interface AddSpeciesPayload {
  commonName: string
  scientificName: string
  taxonGroup?: 'Reptile' | 'Avian' | 'Mammal' | 'Amphibian'
  idPrefix?: string
  defaultImage?: string
  careTemplate?: SpeciesCareTemplate
}

export interface AnimalMeasurementEntry {
  date: string
  value: number
  recordedBy?: string
  note?: string
}

export interface AdminAnimalRecord {
  id: string
  name: string
  speciesId: string
  species: string
  scientificName: string
  speciesTags: string[]
  sex: 'Male' | 'Female' | 'Unknown'
  morph: string
  weightKg: number | null
  lengthCm: number | null
  weightRecordedAt?: string
  lengthRecordedAt?: string
  weightHistory?: AnimalMeasurementEntry[]
  lengthHistory?: AnimalMeasurementEntry[]
  birthDate: string
  acquisitionDate: string
  source: string
  lifeStage: 'Juvenile' | 'Subadult' | 'Adult'
  enclosureId: string | null
  enclosureName: string | null
  facilityId: string | null
  facilityName: string | null
  locationLabel: string | null
  assignmentStatus: 'Active' | 'Unassigned' | 'Archived'
  healthStatus: string
  image: string
  archived: boolean
  notes?: string
  motherId?: string | null
  fatherId?: string | null
  breedingCycleId?: string | null
}

export interface BatchRegisterAnimalEntryInput {
  speciesId: string
  birthDate: string
  name?: string
  morph?: string
  sex?: 'Male' | 'Female' | 'Unknown'
  weightKg?: number | null
  lengthCm?: number | null
  image?: string
  notes?: string
  motherId?: string | null
  fatherId?: string | null
  breedingCycleId?: string | null
  enclosureId?: string | null
}

export interface BatchRegisterAnimalsPayload {
  acquisitionDate: string
  source: string
  entries: BatchRegisterAnimalEntryInput[]
}

export interface UpdateAdminAnimalPayload {
  name?: string
  morph?: string
  sex?: 'Male' | 'Female' | 'Unknown'
  weightKg?: number | null
  lengthCm?: number | null
  birthDate?: string
  acquisitionDate?: string
  source?: string
  image?: string
  notes?: string
  archived?: boolean
}

export type AnimalSortField = 'id' | 'name' | 'species' | 'sex' | 'location' | 'status' | 'healthStatus'
export type SortDirection = 'asc' | 'desc'

export interface AnimalFilterState {
  search: string
  facility: string
  enclosure: string
  species: string
  sex: string
  status: string
  healthStatus: string
}
