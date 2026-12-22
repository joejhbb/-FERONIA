import { buildVetFallbackData, getLocalDateISO } from './vetFallbackData'
import type {
  AnimalRecord,
  ExaminationRecord,
  FollowUpRecord,
  FollowUpRequestRecord,
  MedicalCase,
  ObservationReport,
  RescheduleRequestRecord,
  TreatmentRecord,
} from '../types/veterinary'

export interface FacilityRecord {
  id: string
  name: string
  zone: string
  enclosureCount: number
  animalCapacity: number
  occupancy: number
  leadKeeper: string
  status: 'Operational' | 'Inspection Due'
}

export interface EnclosureItem {
  id: string
  facilityId: string
  facilityName: string
  name: string
  biome: string
  animalCount: number
  capacity: number
  climate: string
  status: 'Optimal' | 'Attention' | 'Quarantine'
}

export interface KeeperTaskItem {
  id: string
  title: string
  facility: string
  enclosureId: string
  assignee: string
  dueTime: string
  priority: 'High' | 'Normal'
  status: 'Pending' | 'In Progress' | 'Completed'
}

export interface InventoryAlertItem {
  id: string
  name: string
  category: 'Feed' | 'Medicine' | 'Supplies'
  currentStock: string
  threshold: string
  percentRemaining: number
  facility: string
  severity: 'Critical' | 'Low'
  restockRequested?: boolean
}

export interface BreedingUpdateItem {
  id: string
  pairCode: string
  species: string
  femaleName: string
  maleName: string
  enclosureId: string
  stage: 'Courtship' | 'Incubation' | 'Hatching Watch' | 'Post-Natal Care'
  summary: string
  updatedAt: string
  status: 'On Track' | 'Needs Review'
}

export interface StaffUserRecord {
  id: string
  name: string
  email: string
  role: 'Admin' | 'Veterinarian' | 'Keeper'
  facilityScope: string
  status: 'Active' | 'On Leave'
  lastActive: string
}

export interface AdminApprovalItem {
  id: string
  type: 'Vet Reschedule' | 'Vet Follow-Up' | 'Inventory Restock' | 'Enclosure Transfer'
  title: string
  requestedBy: string
  requestedAt: string
  details: string
  priority: 'High' | 'Medium' | 'Normal'
  status: 'Pending' | 'Approved' | 'Scheduled'
  animalId?: string
  sourceId?: string
  requestedDate?: string
  requestedTime?: string
}

export interface AdminOperationalSnapshot {
  animals: AnimalRecord[]
  observationReports: ObservationReport[]
  medicalCases: MedicalCase[]
  examinations: ExaminationRecord[]
  treatments: TreatmentRecord[]
  followUps: FollowUpRecord[]
  rescheduleRequests: RescheduleRequestRecord[]
  followUpRequests: FollowUpRequestRecord[]
  facilities: FacilityRecord[]
  enclosures: EnclosureItem[]
  keeperTasks: KeeperTaskItem[]
  inventoryAlerts: InventoryAlertItem[]
  breedingUpdates: BreedingUpdateItem[]
  staffUsers: StaffUserRecord[]
  generalApprovals: AdminApprovalItem[]
  dataSource: 'api' | 'fallback'
}

const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || ''

async function fetchJsonSafe<T>(url: string, timeoutMs = 2500): Promise<T> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return (await res.json()) as T
  } finally {
    window.clearTimeout(timer)
  }
}

export const baselineFacilities: FacilityRecord[] = [
  {
    id: 'FAC-01',
    name: "Main Facility – Owner's Residence",
    zone: "Owner's Residence",
    enclosureCount: 4,
    animalCapacity: 18,
    occupancy: 11,
    leadKeeper: 'Keeper M. Santos',
    status: 'Operational',
  },
  {
    id: 'FAC-02',
    name: 'Front Store',
    zone: 'Display & Intake Sanctuary',
    enclosureCount: 2,
    animalCapacity: 12,
    occupancy: 4,
    leadKeeper: 'Keeper J. Reyes',
    status: 'Operational',
  },
  {
    id: 'FAC-03',
    name: 'Additional Residential Property – For Larger Reptiles',
    zone: 'For Larger Reptiles',
    enclosureCount: 2,
    animalCapacity: 11,
    occupancy: 2,
    leadKeeper: 'Keeper R. Alvarez',
    status: 'Inspection Due',
  },
]

export const baselineEnclosures: EnclosureItem[] = [
  {
    id: 'ENC-01',
    facilityId: 'FAC-02',
    facilityName: 'Savanna & Cervid Sanctuary',
    name: 'Savanna Reserve',
    biome: 'Open Woodland',
    animalCount: 18,
    capacity: 22,
    climate: '26°C · 45% RH',
    status: 'Optimal',
  },
  {
    id: 'ENC-02',
    facilityId: 'FAC-01',
    facilityName: 'North Aviary & Canopy Wing',
    name: 'Aviary North',
    biome: 'High Canopy Flight',
    animalCount: 22,
    capacity: 26,
    climate: '24°C · 60% RH',
    status: 'Optimal',
  },
  {
    id: 'ENC-04',
    facilityId: 'FAC-02',
    facilityName: 'Savanna & Cervid Sanctuary',
    name: 'Nocturnal Primate Habitat',
    biome: 'Humid Forest',
    animalCount: 8,
    capacity: 12,
    climate: '25°C · 68% RH',
    status: 'Optimal',
  },
  {
    id: 'ENC-07',
    facilityId: 'FAC-03',
    facilityName: 'Reptile & Quarantine Center',
    name: 'Reptile Terrarium',
    biome: 'Tropical Vivarium',
    animalCount: 14,
    capacity: 16,
    climate: '31°C · 72% RH',
    status: 'Attention',
  },
  {
    id: 'ENC-11',
    facilityId: 'FAC-03',
    facilityName: 'Reptile & Quarantine Center',
    name: 'Quarantine Bay B',
    biome: 'Biosecure Isolation',
    animalCount: 2,
    capacity: 6,
    climate: '23°C · 50% RH',
    status: 'Quarantine',
  },
  {
    id: 'ENC-12',
    facilityId: 'FAC-01',
    facilityName: 'North Aviary & Canopy Wing',
    name: 'Raptor Recovery Mews',
    biome: 'Sheltered Aviary',
    animalCount: 4,
    capacity: 6,
    climate: '24°C · 55% RH',
    status: 'Optimal',
  },
]

export function getBaselineKeeperTasks(): KeeperTaskItem[] {
  return [
    {
      id: 'TSK-201',
      title: 'Morning raptor diet & hydration check',
      facility: 'North Aviary & Canopy Wing',
      enclosureId: 'ENC-02',
      assignee: 'Keeper M. Santos',
      dueTime: '08:00 AM',
      priority: 'High',
      status: 'Completed',
    },
    {
      id: 'TSK-202',
      title: 'UVB lamp & terrarium humidity calibration',
      facility: 'Reptile & Quarantine Center',
      enclosureId: 'ENC-07',
      assignee: 'Keeper R. Alvarez',
      dueTime: '10:00 AM',
      priority: 'High',
      status: 'In Progress',
    },
    {
      id: 'TSK-203',
      title: 'Tarsier nebulization chamber sanitization',
      facility: 'Savanna & Cervid Sanctuary',
      enclosureId: 'ENC-04',
      assignee: 'Keeper J. Reyes',
      dueTime: '11:30 AM',
      priority: 'High',
      status: 'Pending',
    },
    {
      id: 'TSK-204',
      title: 'Quarantine Bay B biosecurity swab & waste log',
      facility: 'Reptile & Quarantine Center',
      enclosureId: 'ENC-11',
      assignee: 'Keeper M. Santos',
      dueTime: '01:00 PM',
      priority: 'Normal',
      status: 'Pending',
    },
    {
      id: 'TSK-205',
      title: 'Savanna Reserve browse & mineral block refill',
      facility: 'Savanna & Cervid Sanctuary',
      enclosureId: 'ENC-01',
      assignee: 'Keeper J. Reyes',
      dueTime: '02:30 PM',
      priority: 'Normal',
      status: 'Pending',
    },
    {
      id: 'TSK-206',
      title: 'Raptor mews perch inspection & clean',
      facility: 'North Aviary & Canopy Wing',
      enclosureId: 'ENC-12',
      assignee: 'Keeper R. Alvarez',
      dueTime: '04:00 PM',
      priority: 'Normal',
      status: 'Pending',
    },
  ]
}

export const baselineInventoryAlerts: InventoryAlertItem[] = [
  {
    id: 'INV-01',
    name: 'Avian Fortified Pellets',
    category: 'Feed',
    currentStock: '14 kg',
    threshold: '50 kg',
    percentRemaining: 18,
    facility: 'North Aviary & Canopy Wing',
    severity: 'Critical',
  },
  {
    id: 'INV-02',
    name: 'Enrofloxacin Nebulization Vials',
    category: 'Medicine',
    currentStock: '4 vials',
    threshold: '20 vials',
    percentRemaining: 20,
    facility: 'Reptile & Quarantine Center',
    severity: 'Critical',
  },
  {
    id: 'INV-03',
    name: 'Electrolyte Solution (Vet)',
    category: 'Medicine',
    currentStock: '6 bottles',
    threshold: '25 bottles',
    percentRemaining: 24,
    facility: 'Savanna & Cervid Sanctuary',
    severity: 'Low',
  },
  {
    id: 'INV-04',
    name: 'Calcium + D3 Reptile Dust',
    category: 'Supplies',
    currentStock: '3 tubs',
    threshold: '10 tubs',
    percentRemaining: 30,
    facility: 'Reptile & Quarantine Center',
    severity: 'Low',
  },
  {
    id: 'INV-05',
    name: 'Meloxicam Oral Suspension',
    category: 'Medicine',
    currentStock: '2 bottles',
    threshold: '8 bottles',
    percentRemaining: 25,
    facility: 'Reptile & Quarantine Center',
    severity: 'Critical',
  },
]

export function getBaselineBreedingUpdates(): BreedingUpdateItem[] {
  const today = getLocalDateISO(0)
  const yesterday = getLocalDateISO(-1)
  return [
    {
      id: 'BRD-01',
      pairCode: 'BP-04',
      species: 'Palawan Peacock-Pheasant',
      femaleName: 'Sari',
      maleName: 'Lakan',
      enclosureId: 'ENC-11',
      stage: 'Incubation',
      summary: 'Clutch candling completed; 2 viable eggs under thermal monitoring.',
      updatedAt: today,
      status: 'On Track',
    },
    {
      id: 'BRD-02',
      pairCode: 'BP-07',
      species: 'Visayan Spotted Deer',
      femaleName: 'Amihan',
      maleName: 'Bantay',
      enclosureId: 'ENC-01',
      stage: 'Post-Natal Care',
      summary: 'Fawn nursing cadence stable; keeper weight log scheduled tomorrow.',
      updatedAt: yesterday,
      status: 'On Track',
    },
    {
      id: 'BRD-03',
      pairCode: 'BP-09',
      species: 'Philippine Eagle',
      femaleName: 'Mayumi',
      maleName: 'Haribon',
      enclosureId: 'ENC-02',
      stage: 'Courtship',
      summary: 'Nest material exchange observed; awaiting post-checkup clearance.',
      updatedAt: today,
      status: 'Needs Review',
    },
    {
      id: 'BRD-04',
      pairCode: 'BP-11',
      species: 'Brahminy Kite',
      femaleName: 'Maya',
      maleName: 'Datu',
      enclosureId: 'ENC-12',
      stage: 'Hatching Watch',
      summary: 'Humidity raised to 62% ahead of projected hatch window.',
      updatedAt: yesterday,
      status: 'On Track',
    },
  ]
}

export const baselineStaffUsers: StaffUserRecord[] = [
  {
    id: 'USR-01',
    name: 'Facility Admin',
    email: 'admin@feronia.org',
    role: 'Admin',
    facilityScope: 'All Facilities',
    status: 'Active',
    lastActive: 'Online now',
  },
  {
    id: 'USR-02',
    name: 'Dr. Sarah Reyes',
    email: 'vet@feronia.org',
    role: 'Veterinarian',
    facilityScope: 'All Clinical Bays',
    status: 'Active',
    lastActive: '12m ago',
  },
  {
    id: 'USR-03',
    name: 'Keeper M. Santos',
    email: 'm.santos@feronia.org',
    role: 'Keeper',
    facilityScope: 'North Aviary & Quarantine',
    status: 'Active',
    lastActive: '25m ago',
  },
  {
    id: 'USR-04',
    name: 'Keeper J. Reyes',
    email: 'j.reyes@feronia.org',
    role: 'Keeper',
    facilityScope: 'Savanna & Cervid Sanctuary',
    status: 'Active',
    lastActive: '1h ago',
  },
  {
    id: 'USR-05',
    name: 'Keeper R. Alvarez',
    email: 'r.alvarez@feronia.org',
    role: 'Keeper',
    facilityScope: 'Reptile & Quarantine Center',
    status: 'Active',
    lastActive: '40m ago',
  },
]

export function getBaselineGeneralApprovals(): AdminApprovalItem[] {
  const today = getLocalDateISO(0)
  return [
    {
      id: 'APR-301',
      type: 'Inventory Restock',
      title: 'Purchase Order: Avian Fortified Pellets (80 kg)',
      requestedBy: 'Keeper M. Santos',
      requestedAt: `${today} 08:20 AM`,
      details: 'Stock dropped to 18% (14 kg remaining) in North Aviary Wing.',
      priority: 'High',
      status: 'Pending',
    },
    {
      id: 'APR-302',
      type: 'Enclosure Transfer',
      title: 'Transfer Request: ANM-108 Rajah to Recovery Vivarium',
      requestedBy: 'Dr. Sarah Reyes',
      requestedAt: `${today} 09:10 AM`,
      details: 'Quiet post-trauma recovery habitat while forelimb dressing heals.',
      priority: 'High',
      status: 'Pending',
      animalId: 'ANM-108',
    },
    {
      id: 'APR-303',
      type: 'Inventory Restock',
      title: 'Pharmacy Reorder: Enrofloxacin Nebulization Vials',
      requestedBy: 'Dr. Sarah Reyes',
      requestedAt: `${today} 09:45 AM`,
      details: 'Replenish clinical stock for ongoing respiratory care protocol.',
      priority: 'Medium',
      status: 'Pending',
    },
  ]
}

export async function fetchAdminOperationalData(): Promise<AdminOperationalSnapshot> {
  const fallback = buildVetFallbackData([])
  try {
    const [
      animals,
      observationReports,
      medicalCases,
      examinations,
      treatments,
      followUps,
      rescheduleRequests,
      followUpRequests,
      apiFacilities,
      apiEnclosures,
      apiKeeperTasks,
      apiAdminInventory,
    ] = await Promise.all([
      fetchJsonSafe<AnimalRecord[]>(`${API_BASE_URL}/api/animals`),
      fetchJsonSafe<ObservationReport[]>(`${API_BASE_URL}/api/vet/observations`),
      fetchJsonSafe<MedicalCase[]>(`${API_BASE_URL}/api/vet/cases`),
      fetchJsonSafe<ExaminationRecord[]>(`${API_BASE_URL}/api/vet/examinations`),
      fetchJsonSafe<TreatmentRecord[]>(`${API_BASE_URL}/api/vet/treatments`),
      fetchJsonSafe<FollowUpRecord[]>(`${API_BASE_URL}/api/vet/follow-ups`),
      fetchJsonSafe<RescheduleRequestRecord[]>(
        `${API_BASE_URL}/api/vet/reschedule-requests`,
      ).catch(() => []),
      fetchJsonSafe<FollowUpRequestRecord[]>(
        `${API_BASE_URL}/api/vet/follow-up-requests`,
      ).catch(() => []),
      fetchJsonSafe<
        Array<{
          id: string
          name: string
          shortDescription: string
          totalEnclosures: number
          totalCapacity: number
          totalAnimals: number
          status: string
        }>
      >(`${API_BASE_URL}/api/facilities`).catch(() => []),
      fetchJsonSafe<
        Array<{
          id: string
          facilityId: string
          facilityName: string
          name: string
          enclosureType: string
          assignedCount: number
          capacity: number
          environmentalRequirements: string
          operationalStatus: string
        }>
      >(`${API_BASE_URL}/api/enclosures`).catch(() => []),
      fetchJsonSafe<KeeperTaskItem[]>(`${API_BASE_URL}/api/admin/keeper-tasks`).catch(
        () => [],
      ),
      fetchJsonSafe<{ alerts?: InventoryAlertItem[] }>(
        `${API_BASE_URL}/api/admin/inventory`,
      ).catch(() => ({ alerts: [] })),
    ])

    const mappedFacilities: FacilityRecord[] =
      apiFacilities.length > 0
        ? apiFacilities.map((f) => ({
            id: f.id,
            name: f.name,
            zone: f.shortDescription,
            enclosureCount: f.totalEnclosures,
            animalCapacity: f.totalCapacity,
            occupancy: f.totalAnimals,
            leadKeeper: 'Facility Staff',
            status: f.status === 'Maintenance' ? 'Inspection Due' : 'Operational',
          }))
        : baselineFacilities

    const mappedEnclosures: EnclosureItem[] =
      apiEnclosures.length > 0
        ? apiEnclosures.map((e) => ({
            id: e.id,
            facilityId: e.facilityId,
            facilityName: e.facilityName,
            name: e.name,
            biome: e.enclosureType,
            animalCount: e.assignedCount,
            capacity: e.capacity,
            climate: e.environmentalRequirements,
            status: e.operationalStatus === 'Maintenance' ? 'Attention' : 'Optimal',
          }))
        : baselineEnclosures

    const liveKeeperTasks =
      apiKeeperTasks.length > 0 ? apiKeeperTasks : getBaselineKeeperTasks()
    const liveInventoryAlerts =
      Array.isArray(apiAdminInventory.alerts) && apiAdminInventory.alerts.length > 0
        ? apiAdminInventory.alerts
        : baselineInventoryAlerts

    return {
      animals,
      observationReports,
      medicalCases,
      examinations,
      treatments,
      followUps,
      rescheduleRequests,
      followUpRequests,
      facilities: mappedFacilities,
      enclosures: mappedEnclosures,
      keeperTasks: liveKeeperTasks,
      inventoryAlerts: liveInventoryAlerts,
      breedingUpdates: getBaselineBreedingUpdates(),
      staffUsers: baselineStaffUsers,
      generalApprovals: getBaselineGeneralApprovals(),
      dataSource: 'api',
    }
  } catch {
    return {
      animals: fallback.animals,
      observationReports: fallback.observationReports,
      medicalCases: fallback.medicalCases,
      examinations: fallback.examinations,
      treatments: fallback.treatments,
      followUps: fallback.followUps,
      rescheduleRequests: fallback.rescheduleRequests ?? [],
      followUpRequests: fallback.followUpRequests ?? [],
      facilities: baselineFacilities,
      enclosures: baselineEnclosures,
      keeperTasks: getBaselineKeeperTasks(),
      inventoryAlerts: baselineInventoryAlerts,
      breedingUpdates: getBaselineBreedingUpdates(),
      staffUsers: baselineStaffUsers,
      generalApprovals: getBaselineGeneralApprovals(),
      dataSource: 'fallback',
    }
  }
}

export async function approveVetRescheduleRequest(
  requestId: string,
  approvedDate?: string,
  approvedTime?: string,
): Promise<boolean> {
  const res = await fetch(
    `${API_BASE_URL}/api/admin/reschedule-requests/${encodeURIComponent(requestId)}/approve`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        approvedDate,
        approvedTime,
        reviewedBy: 'Facility Admin',
      }),
    },
  )
  return res.ok
}

export async function scheduleVetFollowUpRequest(
  requestId: string,
  scheduledDate: string,
  scheduledTime: string,
): Promise<boolean> {
  const res = await fetch(
    `${API_BASE_URL}/api/admin/follow-up-requests/${encodeURIComponent(requestId)}/schedule`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scheduledDate,
        scheduledTime,
        scheduledBy: 'Facility Admin',
      }),
    },
  )
  return res.ok
}
