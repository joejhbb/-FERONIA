import {
  animalStore,
  getAdminAnimals,
  inventoryCatalog,
  type AdminAnimalRecord,
  type SpeciesCareTemplate,
  type SpeciesRecord,
} from "./animalStore.js";
import {
  facilityStore,
  getEnrichedEnclosures,
  type EnclosureCondition,
  type EnrichedEnclosure,
} from "./facilityStore.js";
import { healthBreedingStore } from "./healthBreedingStore.js";
import { vetStore, type ObservationReport } from "./vetStore.js";

export type KeeperTaskCategory =
  | "Feeding"
  | "Supplement"
  | "Care"
  | "Disinfection"
  | "Measurement";

export type KeeperTaskStatus = "Pending" | "Completed" | "Overdue";

export interface KeeperProfile {
  id: string;
  name: string;
  email: string;
  role: "Keeper";
  shift: string;
  assignedFacilityIds: string[];
  assignedEnclosureIds: string[];
}

export interface KeeperTaskRecord {
  taskKey: string;
  enclosureId: string;
  enclosureName: string;
  facilityId: string;
  facilityName: string;
  speciesId: string;
  speciesName: string;
  category: KeeperTaskCategory;
  title: string;
  subtitle: string;
  ageGroup: "Young" | "Adult" | "All Ages";
  animalCount: number;
  animalIds: string[];
  scheduleLabel: string;
  dueTime: string;
  status: KeeperTaskStatus;
  completedBy: string | null;
  completedAt: string | null;
  itemName?: string;
  templateQuantity?: string;
  inventoryItemId?: string | null;
}

export interface KeeperTaskCompletionEntry {
  taskKey: string;
  date: string;
  completedBy: string;
  completedAt: string;
  enclosureId: string;
  title: string;
}

export interface KeeperEnclosureGroupTasks {
  enclosureId: string;
  enclosureName: string;
  facilityName: string;
  enclosureImage: string;
  speciesNames: string[];
  totalAnimals: number;
  completedCount: number;
  totalCount: number;
  tasks: KeeperTaskRecord[];
}

export interface KeeperBreedingChecklistItem {
  id: string;
  label: string;
  category: "Habitat" | "Climate" | "Nutrition" | "Observation";
  completed: boolean;
  completedBy: string | null;
  completedAt: string | null;
}

export interface KeeperBreedingConcernEntry {
  id: string;
  pairId: string;
  concern: string;
  priority: "High" | "Medium" | "Normal";
  reportedBy: string;
  reportedAt: string;
  observationReportId: string | null;
}

export interface KeeperBreedingPreparationItem {
  pairId: string;
  pairCode: string;
  species: string;
  enclosureId: string;
  enclosureName: string;
  facilityName: string;
  maleId: string;
  maleName: string;
  maleImage: string;
  femaleId: string;
  femaleName: string;
  femaleImage: string;
  adminStatus: string;
  readiness: string;
  stage: string;
  targetDate: string;
  summary: string;
  approvedBy: string;
  temperatureRange: string;
  humidityRange: string;
  checklist: KeeperBreedingChecklistItem[];
  concerns: KeeperBreedingConcernEntry[];
}

export interface EnclosureConditionLogEntry {
  id: string;
  enclosureId: string;
  temperatureC: number;
  humidityPct: number;
  tempWithinRange: boolean;
  humidityWithinRange: boolean;
  overallStatus: "Within Range" | "Out of Range";
  recordedBy: string;
  recordedAt: string;
  notes?: string;
}

export interface KeeperEnclosureSummary {
  id: string;
  facilityId: string;
  facilityName: string;
  name: string;
  enclosureType: string;
  capacity: number;
  assignedCount: number;
  operationalStatus: string;
  condition: EnclosureCondition;
  image: string;
  speciesNames: string[];
  targetTempMin: number;
  targetTempMax: number;
  targetTempLabel: string;
  targetHumidityMin: number;
  targetHumidityMax: number;
  targetHumidityLabel: string;
  latestReading: EnclosureConditionLogEntry | null;
  recentReadings: EnclosureConditionLogEntry[];
  animals: Array<{
    id: string;
    name: string;
    species: string;
    lifeStage: string;
    healthStatus: string;
    image: string;
  }>;
}

export type StockStatus = "In Stock" | "Low" | "Critical";

export interface FacilityInventoryRecord {
  id: string;
  name: string;
  category: "Feed" | "Supplement" | "Medicine" | "Supplies";
  quantityAvailable: number;
  reorderThreshold: number;
  unit: string;
  facility: string;
  status: StockStatus;
  lastUpdatedAt: string;
  lastUpdatedBy: string;
}

export interface InventoryUsageLogEntry {
  id: string;
  itemId: string;
  itemName: string;
  category: FacilityInventoryRecord["category"];
  quantityUsed: number;
  unit: string;
  remainingAfter: number;
  enclosureId: string | null;
  usedBy: string;
  usedAt: string;
  notes?: string;
}

export interface KeeperAnimalView {
  id: string;
  name: string;
  species: string;
  scientificName: string;
  ageGroup: "Young" | "Adult";
  lifeStage: string;
  sex: string;
  morph: string;
  enclosureId: string | null;
  enclosureName: string | null;
  facilityName: string | null;
  healthStatus: string;
  weightKg: number | null;
  lengthCm: number | null;
  image: string;
  careTemplate: SpeciesCareTemplate | null;
  activeMedicalSummary: Array<{
    id: string;
    status: string;
    priority: string;
    reportedConcern: string;
    diagnosis?: string;
    attendingVet: string;
    openedAt: string;
  }>;
  activeTreatments: Array<{
    id: string;
    medication: string;
    dosage: string;
    frequency: string;
    instructions: string;
    endDate: string;
  }>;
  recentObservations: ObservationReport[];
}

const DEFAULT_KEEPER_PROFILE: KeeperProfile = {
  id: "KPR-01",
  name: "Keeper Alex",
  email: "keeper@feronia.org",
  role: "Keeper",
  shift: "Day Shift · 07:00 AM – 04:00 PM",
  assignedFacilityIds: ["FAC-01", "FAC-02", "FAC-03"],
  assignedEnclosureIds: [
    "ENC-001",
    "ENC-002",
    "ENC-003",
    "ENC-004",
    "ENC-005",
    "ENC-007",
  ],
};

function getLocalDateISO(offsetDays = 0): string {
  const now = new Date();
  now.setDate(now.getDate() + offsetDays);
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatTimestamp(date = new Date()): string {
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function parseNumericRange(
  rangeLabel: string,
  fallbackMin: number,
  fallbackMax: number,
): { min: number; max: number } {
  const matches = rangeLabel.match(/-?\d+(?:\.\d+)?/g);
  if (!matches || matches.length === 0) {
    return { min: fallbackMin, max: fallbackMax };
  }
  const first = Number(matches[0]);
  const second = matches.length > 1 ? Number(matches[1]) : first;
  if (!Number.isFinite(first) || !Number.isFinite(second)) {
    return { min: fallbackMin, max: fallbackMax };
  }
  return {
    min: Math.min(first, second),
    max: Math.max(first, second),
  };
}

function computeStockStatus(
  quantityAvailable: number,
  reorderThreshold: number,
): StockStatus {
  if (quantityAvailable <= reorderThreshold * 0.5) return "Critical";
  if (quantityAvailable <= reorderThreshold) return "Low";
  return "In Stock";
}

function normalizeKeeperName(raw?: string): string {
  const cleaned = (raw || "").trim().slice(0, 80);
  return cleaned || DEFAULT_KEEPER_PROFILE.name;
}

function findSpeciesRecord(speciesNameOrId: string): SpeciesRecord | null {
  const normalized = speciesNameOrId.trim().toLowerCase();
  return (
    animalStore.species.find(
      (s) =>
        s.id.toLowerCase() === normalized ||
        s.commonName.toLowerCase() === normalized ||
        s.speciesTags.some((t) => t.toLowerCase() === normalized),
    ) ?? null
  );
}

function formatScheduleText(rawDays: string): string {
  const clean = rawDays.trim();
  if (!clean || clean === "—" || clean.toLowerCase() === "none") return "As needed";
  const lower = clean.toLowerCase();
  if (lower === "daily") return "Daily";
  if (lower === "weekly") return "Weekly";
  if (lower.startsWith("every ")) return clean;
  return `Every ${clean}`;
}

function mapLifeStageToAgeGroup(lifeStage: string): "Young" | "Adult" {
  return lifeStage === "Adult" ? "Adult" : "Young";
}

function buildSeedInventory(): FacilityInventoryRecord[] {
  const nowLabel = formatTimestamp();
  const stockMap: Record<
    string,
    { qty: number; threshold: number; facility: string }
  > = {
    "INV-01": { qty: 1800, threshold: 2500, facility: "Main Facility – Owner's Residence" },
    "INV-06": { qty: 240, threshold: 100, facility: "Main Facility – Owner's Residence" },
    "INV-07": { qty: 14, threshold: 20, facility: "Main Facility – Owner's Residence" },
    "INV-08": { qty: 320, threshold: 150, facility: "Front Store" },
    "INV-09": { qty: 45, threshold: 20, facility: "Additional Residential Property – For Larger Reptiles" },
    "INV-10": { qty: 18, threshold: 12, facility: "Additional Residential Property – For Larger Reptiles" },
    "INV-11": { qty: 4200, threshold: 1500, facility: "Main Facility – Owner's Residence" },
    "INV-12": { qty: 16, threshold: 10, facility: "Main Facility – Owner's Residence" },
    "INV-13": { qty: 24, threshold: 15, facility: "Additional Residential Property – For Larger Reptiles" },
    "INV-04": { qty: 85, threshold: 100, facility: "Main Facility – Owner's Residence" },
    "INV-14": { qty: 140, threshold: 60, facility: "Front Store" },
    "INV-15": { qty: 95, threshold: 50, facility: "Main Facility – Owner's Residence" },
    "INV-16": { qty: 75, threshold: 40, facility: "Main Facility – Owner's Residence" },
    "INV-17": { qty: 160, threshold: 60, facility: "Additional Residential Property – For Larger Reptiles" },
  };

  const catalogItems: FacilityInventoryRecord[] = inventoryCatalog.map((item) => {
    const preset = stockMap[item.id] ?? {
      qty: 100,
      threshold: 40,
      facility: "Main Facility – Owner's Residence",
    };
    return {
      id: item.id,
      name: item.name,
      category: item.category,
      quantityAvailable: preset.qty,
      reorderThreshold: preset.threshold,
      unit: item.defaultUnit,
      facility: preset.facility,
      status: computeStockStatus(preset.qty, preset.threshold),
      lastUpdatedAt: nowLabel,
      lastUpdatedBy: "Facility Admin",
    };
  });

  // Add essential non-duplicate husbandry medicine & enclosure supplies
  const extraSupplies: FacilityInventoryRecord[] = [
    {
      id: "INV-18",
      name: "Chlorhexidine Enclosure Disinfectant",
      category: "Supplies",
      quantityAvailable: 4,
      reorderThreshold: 6,
      unit: "L",
      facility: "Main Facility – Owner's Residence",
      status: computeStockStatus(4, 6),
      lastUpdatedAt: nowLabel,
      lastUpdatedBy: "Facility Admin",
    },
    {
      id: "INV-19",
      name: "Electrolyte Hydration Sachets",
      category: "Medicine",
      quantityAvailable: 12,
      reorderThreshold: 15,
      unit: "packs",
      facility: "Main Facility – Owner's Residence",
      status: computeStockStatus(12, 15),
      lastUpdatedAt: nowLabel,
      lastUpdatedBy: "Dr. Sarah Reyes",
    },
    {
      id: "INV-20",
      name: "Sphagnum Moss (Lay Box Substrate)",
      category: "Supplies",
      quantityAvailable: 18,
      reorderThreshold: 8,
      unit: "bags",
      facility: "Front Store",
      status: computeStockStatus(18, 8),
      lastUpdatedAt: nowLabel,
      lastUpdatedBy: "Facility Admin",
    },
  ];

  return [...catalogItems, ...extraSupplies];
}

function buildDefaultChecklistForPair(
  pairId: string,
  species: string,
): KeeperBreedingChecklistItem[] {
  const lower = species.toLowerCase();
  const isPython = lower.includes("python");
  const isGecko = lower.includes("gecko");
  const isIguana = lower.includes("iguana");

  return [
    {
      id: `${pairId}-CHK-1`,
      label: isIguana
        ? "Prepare deep nesting box with damp soil/sand mix and verify nesting cover"
        : isPython
          ? "Sanitize enclosure and stage humid sphagnum moss lay box"
          : isGecko
            ? "Install moist vermiculite lay box in cool hide zone"
            : "Sanitize breeding enclosure and prepare nesting substrate",
      category: "Habitat",
      completed: pairId === "BRD-01",
      completedBy: pairId === "BRD-01" ? DEFAULT_KEEPER_PROFILE.name : null,
      completedAt: pairId === "BRD-01" ? "Today, 07:45 AM" : null,
    },
    {
      id: `${pairId}-CHK-2`,
      label: "Verify basking & ambient temperature and humidity match species care template",
      category: "Climate",
      completed: pairId === "BRD-01",
      completedBy: pairId === "BRD-01" ? DEFAULT_KEEPER_PROFILE.name : null,
      completedAt: pairId === "BRD-01" ? "Today, 08:05 AM" : null,
    },
    {
      id: `${pairId}-CHK-3`,
      label: "Provide pre-breeding nutrition & calcium/vitamin supplementation per care guide",
      category: "Nutrition",
      completed: false,
      completedBy: null,
      completedAt: null,
    },
    {
      id: `${pairId}-CHK-4`,
      label: "Monitor pair behavior, appetite, and signs of stress or aggression",
      category: "Observation",
      completed: false,
      completedBy: null,
      completedAt: null,
    },
  ];
}

function createInitialKeeperStore() {
  const today = getLocalDateISO(0);
  const taskCompletions = new Map<string, KeeperTaskCompletionEntry>();

  // Seed one morning task already completed so dashboard & keeper views reflect realistic live state
  const preCompletedKey = `ENC-001::care::clean`;
  taskCompletions.set(`${today}::${preCompletedKey}`, {
    taskKey: preCompletedKey,
    date: today,
    completedBy: DEFAULT_KEEPER_PROFILE.name,
    completedAt: "Today, 07:30 AM",
    enclosureId: "ENC-001",
    title: "Clean Enclosure",
  });

  const conditionLogs: EnclosureConditionLogEntry[] = [
    {
      id: "COND-101",
      enclosureId: "ENC-001",
      temperatureC: 29.5,
      humidityPct: 72,
      tempWithinRange: true,
      humidityWithinRange: true,
      overallStatus: "Within Range",
      recordedBy: DEFAULT_KEEPER_PROFILE.name,
      recordedAt: "Today, 07:40 AM",
      notes: "Morning misting complete; basking gradient stable.",
    },
    {
      id: "COND-102",
      enclosureId: "ENC-002",
      temperatureC: 33.2,
      humidityPct: 36,
      tempWithinRange: true,
      humidityWithinRange: true,
      overallStatus: "Within Range",
      recordedBy: DEFAULT_KEEPER_PROFILE.name,
      recordedAt: "Today, 07:55 AM",
      notes: "UVB lamp checked and basking rock warm.",
    },
    {
      id: "COND-103",
      enclosureId: "ENC-003",
      temperatureC: 25.1,
      humidityPct: 48,
      tempWithinRange: false,
      humidityWithinRange: false,
      overallStatus: "Out of Range",
      recordedBy: DEFAULT_KEEPER_PROFILE.name,
      recordedAt: "Today, 08:10 AM",
      notes: "Humidity dipped below target; thermostat sensor needs check.",
    },
    {
      id: "COND-104",
      enclosureId: "ENC-005",
      temperatureC: 29.8,
      humidityPct: 52,
      tempWithinRange: true,
      humidityWithinRange: true,
      overallStatus: "Within Range",
      recordedBy: DEFAULT_KEEPER_PROFILE.name,
      recordedAt: "Today, 08:25 AM",
    },
  ];

  const breedingChecklists = new Map<string, KeeperBreedingChecklistItem[]>();
  const breedingConcerns: KeeperBreedingConcernEntry[] = [];
  const inventory = buildSeedInventory();
  const inventoryUsageHistory: InventoryUsageLogEntry[] = [
    {
      id: "USE-101",
      itemId: "INV-11",
      itemName: "Leafy Greens & Squash Mix",
      category: "Feed",
      quantityUsed: 450,
      unit: "g",
      remainingAfter: 4200,
      enclosureId: "ENC-001",
      usedBy: DEFAULT_KEEPER_PROFILE.name,
      usedAt: "Today, 08:00 AM",
      notes: "Morning feeding for Adult & Young Green Iguanas",
    },
  ];

  return {
    profile: DEFAULT_KEEPER_PROFILE,
    taskCompletions,
    conditionLogs,
    breedingChecklists,
    breedingConcerns,
    inventory,
    inventoryUsageHistory,
  };
}

export const keeperStore = createInitialKeeperStore();

export function isEnclosureAssignedToKeeper(enclosureId: string): boolean {
  return keeperStore.profile.assignedEnclosureIds.includes(enclosureId);
}

export function getKeeperProfile(): KeeperProfile {
  return {
    ...keeperStore.profile,
    assignedFacilityIds: [...keeperStore.profile.assignedFacilityIds],
    assignedEnclosureIds: [...keeperStore.profile.assignedEnclosureIds],
  };
}

/**
 * Dynamically generates grouped daily/weekly/monthly tasks directly from
 * Admin's live Species-Based Care Templates + live Enclosures & Animals.
 */
export function getKeeperTasksSnapshot(options?: { includeAllEnclosures?: boolean }): {
  date: string;
  keeperName: string;
  summary: {
    total: number;
    pending: number;
    completed: number;
    overdue: number;
  };
  enclosureGroups: KeeperEnclosureGroupTasks[];
  allTasks: KeeperTaskRecord[];
} {
  const todayIso = getLocalDateISO(0);
  const currentHour = new Date().getHours();
  const enrichedEnclosures = getEnrichedEnclosures();
  const activeAnimals = getAdminAnimals().filter((a) => !a.archived && a.enclosureId);

  const targetEnclosures = options?.includeAllEnclosures
    ? enrichedEnclosures
    : enrichedEnclosures.filter((enc) => isEnclosureAssignedToKeeper(enc.id));

  const enclosureGroups: KeeperEnclosureGroupTasks[] = [];
  const allTasks: KeeperTaskRecord[] = [];

  for (const enc of targetEnclosures) {
    const encAnimals = activeAnimals.filter((a) => a.enclosureId === enc.id);
    if (encAnimals.length === 0) continue;

    // Collect distinct species in this enclosure
    const speciesById = new Map<string, SpeciesRecord>();
    for (const animal of encAnimals) {
      const sp =
        findSpeciesRecord(animal.speciesId) || findSpeciesRecord(animal.species);
      if (sp) speciesById.set(sp.id, sp);
    }

    const tasks: KeeperTaskRecord[] = [];
    const primarySpecies = Array.from(speciesById.values())[0] ?? null;

    // 1. Enclosure-level care tasks from Admin Species-Based Care Template
    const careTasksSource = primarySpecies?.careTemplate.careTasks ?? [
      { id: "clean", label: "Clean Enclosure", frequency: "Daily" as const },
      { id: "water", label: "Provide Water", frequency: "Daily" as const },
      { id: "conditions", label: "Keep Proper Conditions", frequency: "Daily" as const },
      { id: "disinfect", label: "Disinfect Enclosure", frequency: "Weekly" as const },
    ];

    const careDueTimes: Record<string, string> = {
      clean: "08:30 AM",
      water: "09:00 AM",
      conditions: "10:00 AM",
      disinfect: "02:00 PM",
    };

    for (const ct of careTasksSource) {
      const taskKey = `${enc.id}::care::${ct.id}`;
      const completion = keeperStore.taskCompletions.get(`${todayIso}::${taskKey}`);
      const isOverdue =
        !completion &&
        ct.id === "clean" &&
        currentHour >= 11 &&
        enc.id === "ENC-003";

      const isDisinfect = ct.label.toLowerCase().includes("disinfect");
      const dueTime = careDueTimes[ct.id] ?? "11:00 AM";

      tasks.push({
        taskKey,
        enclosureId: enc.id,
        enclosureName: enc.name,
        facilityId: enc.facilityId,
        facilityName: enc.facilityName,
        speciesId: primarySpecies?.id ?? "SPECIES",
        speciesName: Array.from(new Set(encAnimals.map((a) => a.species))).join(", "),
        category: isDisinfect ? "Disinfection" : "Care",
        title: ct.label,
        subtitle:
          ct.id === "conditions" && primarySpecies
            ? `Target: ${primarySpecies.careTemplate.enclosureConditions.temperatureRange} · ${primarySpecies.careTemplate.enclosureConditions.humidityRange}`
            : `${enc.name} (${encAnimals.length} ${encAnimals.length === 1 ? "animal" : "animals"})`,
        ageGroup: "All Ages",
        animalCount: encAnimals.length,
        animalIds: encAnimals.map((a) => a.id),
        scheduleLabel:
          ct.frequency === "Weekly"
            ? "Weekly"
            : ct.frequency === "Monthly"
              ? "Every 1st of the month"
              : ct.frequency,
        dueTime,
        status: completion ? "Completed" : isOverdue ? "Overdue" : "Pending",
        completedBy: completion?.completedBy ?? null,
        completedAt: completion?.completedAt ?? null,
      });
    }

    // 2. Group animals by (speciesId, ageGroup) so same enclosure + species + age group share ONE feeding & ONE supplement task
    const ageSpeciesGroups = new Map<
      string,
      { species: SpeciesRecord; ageGroup: "Young" | "Adult"; animals: AdminAnimalRecord[] }
    >();

    for (const animal of encAnimals) {
      const sp =
        findSpeciesRecord(animal.speciesId) || findSpeciesRecord(animal.species);
      if (!sp) continue;
      const ageGroup = mapLifeStageToAgeGroup(animal.lifeStage);
      const groupKey = `${sp.id}::${ageGroup}`;
      const existing = ageSpeciesGroups.get(groupKey);
      if (existing) {
        existing.animals.push(animal);
      } else {
        ageSpeciesGroups.set(groupKey, {
          species: sp,
          ageGroup,
          animals: [animal],
        });
      }
    }

    for (const group of ageSpeciesGroups.values()) {
      const guideRow =
        group.species.careTemplate.feedingGuide.find(
          (r) => r.ageGroup === group.ageGroup,
        ) ?? group.species.careTemplate.feedingGuide[0];

      if (guideRow) {
        // Grouped Feeding Task
        const feedKey = `${enc.id}::feed::${group.species.id}::${group.ageGroup}`;
        const feedCompletion = keeperStore.taskCompletions.get(`${todayIso}::${feedKey}`);
        tasks.push({
          taskKey: feedKey,
          enclosureId: enc.id,
          enclosureName: enc.name,
          facilityId: enc.facilityId,
          facilityName: enc.facilityName,
          speciesId: group.species.id,
          speciesName: group.species.commonName,
          category: "Feeding",
          title: `Feed ${group.ageGroup} ${group.species.commonName}`,
          subtitle: `${guideRow.foodName} · ${guideRow.foodQuantity} per animal`,
          ageGroup: group.ageGroup,
          animalCount: group.animals.length,
          animalIds: group.animals.map((a) => a.id),
          scheduleLabel: formatScheduleText(guideRow.feedingDays),
          dueTime: "09:30 AM",
          status: feedCompletion ? "Completed" : "Pending",
          completedBy: feedCompletion?.completedBy ?? null,
          completedAt: feedCompletion?.completedAt ?? null,
          itemName: guideRow.foodName,
          templateQuantity: guideRow.foodQuantity,
          inventoryItemId: guideRow.foodInventoryId,
        });

        // Grouped Supplement Task (only when template specifies a supplement)
        if (
          guideRow.supplementName &&
          guideRow.supplementName.toLowerCase() !== "none" &&
          guideRow.supplementName !== "—"
        ) {
          const suppKey = `${enc.id}::supplement::${group.species.id}::${group.ageGroup}`;
          const suppCompletion = keeperStore.taskCompletions.get(`${todayIso}::${suppKey}`);
          tasks.push({
            taskKey: suppKey,
            enclosureId: enc.id,
            enclosureName: enc.name,
            facilityId: enc.facilityId,
            facilityName: enc.facilityName,
            speciesId: group.species.id,
            speciesName: group.species.commonName,
            category: "Supplement",
            title: `Give Supplement (${group.ageGroup} ${group.species.commonName})`,
            subtitle: `${guideRow.supplementName} · ${guideRow.supplementQuantity}`,
            ageGroup: group.ageGroup,
            animalCount: group.animals.length,
            animalIds: group.animals.map((a) => a.id),
            scheduleLabel: formatScheduleText(guideRow.supplementDays),
            dueTime: "09:45 AM",
            status: suppCompletion ? "Completed" : "Pending",
            completedBy: suppCompletion?.completedBy ?? null,
            completedAt: suppCompletion?.completedAt ?? null,
            itemName: guideRow.supplementName,
            templateQuantity: guideRow.supplementQuantity,
            inventoryItemId: guideRow.supplementInventoryId,
          });
        }
      }
    }

    // 3. Scheduled monthly weight/length measurement check (grouped per enclosure)
    const measKey = `${enc.id}::measurement::monthly`;
    const measCompletion = keeperStore.taskCompletions.get(`${todayIso}::${measKey}`);
    tasks.push({
      taskKey: measKey,
      enclosureId: enc.id,
      enclosureName: enc.name,
      facilityId: enc.facilityId,
      facilityName: enc.facilityName,
      speciesId: primarySpecies?.id ?? "SPECIES",
      speciesName: Array.from(new Set(encAnimals.map((a) => a.species))).join(", "),
      category: "Measurement",
      title: "Scheduled Weight & Length Check",
      subtitle: `Record monthly growth checks for ${encAnimals.length} ${encAnimals.length === 1 ? "animal" : "animals"}`,
      ageGroup: "All Ages",
      animalCount: encAnimals.length,
      animalIds: encAnimals.map((a) => a.id),
      scheduleLabel: "Every 1st of the month",
      dueTime: "03:00 PM",
      status: measCompletion ? "Completed" : "Pending",
      completedBy: measCompletion?.completedBy ?? null,
      completedAt: measCompletion?.completedAt ?? null,
    });

    const completedCount = tasks.filter((t) => t.status === "Completed").length;
    enclosureGroups.push({
      enclosureId: enc.id,
      enclosureName: enc.name,
      facilityName: enc.facilityName,
      enclosureImage: enc.image,
      speciesNames: Array.from(new Set(encAnimals.map((a) => a.species))),
      totalAnimals: encAnimals.length,
      completedCount,
      totalCount: tasks.length,
      tasks,
    });

    allTasks.push(...tasks);
  }

  const completed = allTasks.filter((t) => t.status === "Completed").length;
  const overdue = allTasks.filter((t) => t.status === "Overdue").length;
  const pending = allTasks.filter((t) => t.status === "Pending").length;

  return {
    date: todayIso,
    keeperName: keeperStore.profile.name,
    summary: {
      total: allTasks.length,
      pending,
      completed,
      overdue,
    },
    enclosureGroups,
    allTasks,
  };
}

/**
 * Idempotent task completion: records Keeper name & timestamp without duplicating completions.
 */
export function completeKeeperTaskInStore(params: {
  taskKey: string;
  completedBy?: string;
}): { ok: true; task: KeeperTaskRecord } | { ok: false; error: string; statusCode?: number } {
  const snapshot = getKeeperTasksSnapshot();
  const target = snapshot.allTasks.find((t) => t.taskKey === params.taskKey);
  if (!target) {
    return {
      ok: false,
      error: "Task not found or not assigned to your enclosures.",
      statusCode: 404,
    };
  }

  if (!isEnclosureAssignedToKeeper(target.enclosureId)) {
    return {
      ok: false,
      error: "Forbidden: You are not assigned to this enclosure.",
      statusCode: 403,
    };
  }

  const todayIso = getLocalDateISO(0);
  const mapKey = `${todayIso}::${target.taskKey}`;
  const existing = keeperStore.taskCompletions.get(mapKey);

  // Idempotent: if already completed today, return existing record unchanged
  if (existing) {
    return {
      ok: true,
      task: {
        ...target,
        status: "Completed",
        completedBy: existing.completedBy,
        completedAt: existing.completedAt,
      },
    };
  }

  const entry: KeeperTaskCompletionEntry = {
    taskKey: target.taskKey,
    date: todayIso,
    completedBy: normalizeKeeperName(params.completedBy),
    completedAt: formatTimestamp(),
    enclosureId: target.enclosureId,
    title: target.title,
  };
  keeperStore.taskCompletions.set(mapKey, entry);

  return {
    ok: true,
    task: {
      ...target,
      status: "Completed",
      completedBy: entry.completedBy,
      completedAt: entry.completedAt,
    },
  };
}

/**
 * Admin-assigned breeding pairs & preparation checklists (Keeper cannot create pairs or approve readiness).
 */
export function getKeeperBreedingPreparations(): KeeperBreedingPreparationItem[] {
  const assignedPairs = healthBreedingStore.breedingPairs.filter(
    (pair) =>
      pair.status !== "Completed" &&
      isEnclosureAssignedToKeeper(pair.enclosureId),
  );

  return assignedPairs.map((pair) => {
    let checklist = keeperStore.breedingChecklists.get(pair.id);
    if (!checklist) {
      checklist = buildDefaultChecklistForPair(pair.id, pair.species);
      keeperStore.breedingChecklists.set(pair.id, checklist);
    }

    const sp = findSpeciesRecord(pair.species);
    const concerns = keeperStore.breedingConcerns.filter(
      (c) => c.pairId === pair.id,
    );

    return {
      pairId: pair.id,
      pairCode: pair.pairCode,
      species: pair.species,
      enclosureId: pair.enclosureId,
      enclosureName: pair.enclosureName,
      facilityName: pair.facilityName,
      maleId: pair.maleId,
      maleName: pair.maleName,
      maleImage: pair.maleImage,
      femaleId: pair.femaleId,
      femaleName: pair.femaleName,
      femaleImage: pair.femaleImage,
      adminStatus: pair.status,
      readiness: pair.readiness,
      stage: pair.stage,
      targetDate: pair.targetDate,
      summary: pair.summary,
      approvedBy: pair.assessedBy || "Facility Admin",
      temperatureRange:
        sp?.careTemplate.enclosureConditions.temperatureRange ?? "26 – 31 °C",
      humidityRange:
        sp?.careTemplate.enclosureConditions.humidityRange ?? "55 – 70 %",
      checklist: checklist.map((c) => ({ ...c })),
      concerns: concerns.map((c) => ({ ...c })),
    };
  });
}

export function toggleKeeperBreedingChecklistItem(params: {
  pairId: string;
  itemId: string;
  completed: boolean;
  completedBy?: string;
}):
  | { ok: true; preparation: KeeperBreedingPreparationItem }
  | { ok: false; error: string; statusCode?: number } {
  const pair = healthBreedingStore.breedingPairs.find((p) => p.id === params.pairId);
  if (!pair || pair.status === "Completed") {
    return { ok: false, error: "Assigned breeding preparation not found.", statusCode: 404 };
  }
  if (!isEnclosureAssignedToKeeper(pair.enclosureId)) {
    return {
      ok: false,
      error: "Forbidden: This breeding enclosure is not assigned to you.",
      statusCode: 403,
    };
  }

  let checklist = keeperStore.breedingChecklists.get(pair.id);
  if (!checklist) {
    checklist = buildDefaultChecklistForPair(pair.id, pair.species);
    keeperStore.breedingChecklists.set(pair.id, checklist);
  }

  const item = checklist.find((i) => i.id === params.itemId);
  if (!item) {
    return { ok: false, error: "Checklist item not found.", statusCode: 404 };
  }

  item.completed = Boolean(params.completed);
  item.completedBy = item.completed ? normalizeKeeperName(params.completedBy) : null;
  item.completedAt = item.completed ? formatTimestamp() : null;

  const updated = getKeeperBreedingPreparations().find((p) => p.pairId === pair.id);
  if (!updated) {
    return { ok: false, error: "Unable to load updated breeding preparation.", statusCode: 500 };
  }
  return { ok: true, preparation: updated };
}

export function submitKeeperBreedingConcern(params: {
  pairId: string;
  concern: string;
  priority?: "High" | "Medium" | "Normal";
  reportedBy?: string;
}):
  | { ok: true; entry: KeeperBreedingConcernEntry; observationReport: ObservationReport }
  | { ok: false; error: string; statusCode?: number } {
  const pair = healthBreedingStore.breedingPairs.find((p) => p.id === params.pairId);
  if (!pair) {
    return { ok: false, error: "Breeding pair not found.", statusCode: 404 };
  }
  if (!isEnclosureAssignedToKeeper(pair.enclosureId)) {
    return {
      ok: false,
      error: "Forbidden: This breeding enclosure is not assigned to you.",
      statusCode: 403,
    };
  }

  const trimmed = params.concern.trim().slice(0, 600);
  if (trimmed.length < 4) {
    return { ok: false, error: "Please enter a clear observation or concern.", statusCode: 400 };
  }

  const priority: "High" | "Medium" | "Normal" =
    params.priority === "High" || params.priority === "Medium"
      ? params.priority
      : "Normal";
  const keeperName = normalizeKeeperName(params.reportedBy);
  const nowStr = formatTimestamp();

  // Sync observation directly into Vet/Admin observationReports
  const obs: ObservationReport = {
    id: `OBS-${300 + vetStore.observationReports.length + 1}`,
    animalId: pair.femaleId,
    caseId: null,
    concern: `[Breeding Prep ${pair.pairCode} · ${pair.enclosureId}] ${trimmed}`,
    priority,
    reportedByKeeper: keeperName,
    reportedAt: nowStr,
    isNew: true,
    status: "Pending Review",
  };
  vetStore.observationReports.unshift(obs);

  const entry: KeeperBreedingConcernEntry = {
    id: `BCON-${100 + keeperStore.breedingConcerns.length + 1}`,
    pairId: pair.id,
    concern: trimmed,
    priority,
    reportedBy: keeperName,
    reportedAt: nowStr,
    observationReportId: obs.id,
  };
  keeperStore.breedingConcerns.unshift(entry);

  return { ok: true, entry, observationReport: obs };
}

/**
 * Assigned enclosures enriched with live Species-Based Care Template temperature & humidity ranges.
 */
export function getKeeperEnclosures(): KeeperEnclosureSummary[] {
  const enriched = getEnrichedEnclosures().filter((e) =>
    isEnclosureAssignedToKeeper(e.id),
  );
  const allAnimals = getAdminAnimals().filter((a) => !a.archived);

  return enriched.map((enc: EnrichedEnclosure) => {
    const encAnimals = allAnimals.filter((a) => a.enclosureId === enc.id);
    const speciesNames = Array.from(new Set(encAnimals.map((a) => a.species)));
    const matchedSpecies =
      speciesNames
        .map((name) => findSpeciesRecord(name))
        .find((s): s is SpeciesRecord => Boolean(s)) ??
      enc.compatibleSpecies
        .map((name: string) => findSpeciesRecord(name))
        .find((s: SpeciesRecord | null): s is SpeciesRecord => Boolean(s)) ??
      null;

    const targetTempLabel =
      matchedSpecies?.careTemplate.enclosureConditions.temperatureRange ?? "26 – 31 °C";
    const targetHumidityLabel =
      matchedSpecies?.careTemplate.enclosureConditions.humidityRange ?? "55 – 70 %";

    const tempBounds = parseNumericRange(targetTempLabel, 26, 31);
    const humidityBounds = parseNumericRange(targetHumidityLabel, 55, 70);

    const logs = keeperStore.conditionLogs.filter((l) => l.enclosureId === enc.id);

    return {
      id: enc.id,
      facilityId: enc.facilityId,
      facilityName: enc.facilityName,
      name: enc.name,
      enclosureType: enc.enclosureType,
      capacity: enc.capacity,
      assignedCount: enc.assignedCount,
      operationalStatus: enc.operationalStatus,
      condition: enc.condition,
      image: enc.image,
      speciesNames,
      targetTempMin: tempBounds.min,
      targetTempMax: tempBounds.max,
      targetTempLabel,
      targetHumidityMin: humidityBounds.min,
      targetHumidityMax: humidityBounds.max,
      targetHumidityLabel,
      latestReading: logs[0] ?? null,
      recentReadings: logs.slice(0, 6),
      animals: encAnimals.map((a) => ({
        id: a.id,
        name: a.name || a.id,
        species: a.species,
        lifeStage: a.lifeStage,
        healthStatus: a.healthStatus,
        image: a.image,
      })),
    };
  });
}

export function recordKeeperEnclosureCondition(params: {
  enclosureId: string;
  temperatureC: number;
  humidityPct: number;
  notes?: string;
  recordedBy?: string;
}):
  | { ok: true; log: EnclosureConditionLogEntry; enclosure: KeeperEnclosureSummary }
  | { ok: false; error: string; statusCode?: number } {
  if (!isEnclosureAssignedToKeeper(params.enclosureId)) {
    return {
      ok: false,
      error: "Forbidden: You are not assigned to this enclosure.",
      statusCode: 403,
    };
  }

  const encSummary = getKeeperEnclosures().find((e) => e.id === params.enclosureId);
  const rawEnc = facilityStore.enclosures.find((e) => e.id === params.enclosureId);
  if (!encSummary || !rawEnc) {
    return { ok: false, error: "Enclosure not found.", statusCode: 404 };
  }

  if (
    !Number.isFinite(params.temperatureC) ||
    params.temperatureC < -10 ||
    params.temperatureC > 65
  ) {
    return {
      ok: false,
      error: "Temperature must be a valid number between -10°C and 65°C.",
      statusCode: 400,
    };
  }

  if (
    !Number.isFinite(params.humidityPct) ||
    params.humidityPct < 0 ||
    params.humidityPct > 100
  ) {
    return {
      ok: false,
      error: "Humidity must be a valid percentage between 0% and 100%.",
      statusCode: 400,
    };
  }

  const tempWithinRange =
    params.temperatureC >= encSummary.targetTempMin &&
    params.temperatureC <= encSummary.targetTempMax;
  const humidityWithinRange =
    params.humidityPct >= encSummary.targetHumidityMin &&
    params.humidityPct <= encSummary.targetHumidityMax;
  const overallStatus =
    tempWithinRange && humidityWithinRange ? "Within Range" : "Out of Range";

  const keeperName = normalizeKeeperName(params.recordedBy);
  const cleanNotes = params.notes?.trim().slice(0, 400) || undefined;

  const log: EnclosureConditionLogEntry = {
    id: `COND-${100 + keeperStore.conditionLogs.length + 1}`,
    enclosureId: encSummary.id,
    temperatureC: Math.round(params.temperatureC * 10) / 10,
    humidityPct: Math.round(params.humidityPct * 10) / 10,
    tempWithinRange,
    humidityWithinRange,
    overallStatus,
    recordedBy: keeperName,
    recordedAt: formatTimestamp(),
    notes: cleanNotes,
  };

  keeperStore.conditionLogs.unshift(log);

  // Sync with Admin facility store when reading is out of range or recovered
  if (overallStatus === "Out of Range") {
    rawEnc.condition = "Needs Attention";
    facilityStore.inspections.unshift({
      id: `INS-${100 + facilityStore.inspections.length + 1}`,
      enclosureId: rawEnc.id,
      inspectionDate: getLocalDateISO(0),
      condition: "Needs Attention",
      findings: `Climate check out of range: ${log.temperatureC}°C (target ${encSummary.targetTempLabel}), ${log.humidityPct}% RH (target ${encSummary.targetHumidityLabel}).${cleanNotes ? ` ${cleanNotes}` : ""}`,
      actionTaken: "Logged by Keeper for Admin review.",
      inspectedBy: keeperName,
      nextInspectionDate: rawEnc.nextInspectionDate,
    });
  } else if (rawEnc.condition === "Needs Attention" && rawEnc.operationalStatus === "Active") {
    rawEnc.condition = "Good";
  }

  const updated = getKeeperEnclosures().find((e) => e.id === params.enclosureId)!;
  return { ok: true, log, enclosure: updated };
}

export function reportKeeperEnclosureMaintenance(params: {
  enclosureId: string;
  issue: string;
  reportedBy?: string;
}):
  | { ok: true; inspectionId: string }
  | { ok: false; error: string; statusCode?: number } {
  if (!isEnclosureAssignedToKeeper(params.enclosureId)) {
    return {
      ok: false,
      error: "Forbidden: You are not assigned to this enclosure.",
      statusCode: 403,
    };
  }

  const rawEnc = facilityStore.enclosures.find((e) => e.id === params.enclosureId);
  if (!rawEnc) {
    return { ok: false, error: "Enclosure not found.", statusCode: 404 };
  }

  const cleanIssue = params.issue.trim().slice(0, 600);
  if (cleanIssue.length < 4) {
    return {
      ok: false,
      error: "Please describe the maintenance concern.",
      statusCode: 400,
    };
  }

  const keeperName = normalizeKeeperName(params.reportedBy);
  const inspectionId = `INS-${100 + facilityStore.inspections.length + 1}`;
  rawEnc.condition = "Needs Attention";
  rawEnc.lastInspectionDate = getLocalDateISO(0);

  facilityStore.inspections.unshift({
    id: inspectionId,
    enclosureId: rawEnc.id,
    inspectionDate: getLocalDateISO(0),
    condition: "Needs Attention",
    findings: `[Keeper Maintenance Report] ${cleanIssue}`,
    actionTaken: "Pending Admin maintenance review.",
    inspectedBy: keeperName,
    nextInspectionDate: rawEnc.nextInspectionDate,
  });

  return { ok: true, inspectionId };
}

/**
 * Facility inventory & Keeper usage logging (deducts canonical stock immediately for Admin alerts).
 */
export function getFacilityInventoryPayload(): {
  items: FacilityInventoryRecord[];
  usageHistory: InventoryUsageLogEntry[];
} {
  return {
    items: keeperStore.inventory.map((item) => ({ ...item })),
    usageHistory: keeperStore.inventoryUsageHistory.slice(0, 30).map((u) => ({ ...u })),
  };
}

export function recordKeeperInventoryUsage(params: {
  itemId: string;
  quantityUsed: number;
  enclosureId?: string | null;
  notes?: string;
  usedBy?: string;
}):
  | { ok: true; item: FacilityInventoryRecord; usage: InventoryUsageLogEntry }
  | { ok: false; error: string; statusCode?: number } {
  const item = keeperStore.inventory.find((i) => i.id === params.itemId);
  if (!item) {
    return { ok: false, error: "Inventory item not found.", statusCode: 404 };
  }

  if (
    !Number.isFinite(params.quantityUsed) ||
    params.quantityUsed <= 0
  ) {
    return {
      ok: false,
      error: "Usage quantity must be a positive number.",
      statusCode: 400,
    };
  }

  if (params.quantityUsed > item.quantityAvailable) {
    return {
      ok: false,
      error: `Requested usage (${params.quantityUsed} ${item.unit}) exceeds available stock (${item.quantityAvailable} ${item.unit}).`,
      statusCode: 400,
    };
  }

  if (params.enclosureId && !isEnclosureAssignedToKeeper(params.enclosureId)) {
    return {
      ok: false,
      error: "Forbidden: Selected enclosure is not assigned to you.",
      statusCode: 403,
    };
  }

  const keeperName = normalizeKeeperName(params.usedBy);
  const nowLabel = formatTimestamp();
  const roundedRemaining =
    Math.round((item.quantityAvailable - params.quantityUsed) * 100) / 100;

  item.quantityAvailable = Math.max(0, roundedRemaining);
  item.status = computeStockStatus(item.quantityAvailable, item.reorderThreshold);
  item.lastUpdatedAt = nowLabel;
  item.lastUpdatedBy = keeperName;

  const usage: InventoryUsageLogEntry = {
    id: `USE-${100 + keeperStore.inventoryUsageHistory.length + 1}`,
    itemId: item.id,
    itemName: item.name,
    category: item.category,
    quantityUsed: params.quantityUsed,
    unit: item.unit,
    remainingAfter: item.quantityAvailable,
    enclosureId: params.enclosureId || null,
    usedBy: keeperName,
    usedAt: nowLabel,
    notes: params.notes?.trim().slice(0, 400) || undefined,
  };

  keeperStore.inventoryUsageHistory.unshift(usage);

  return { ok: true, item: { ...item }, usage };
}

/**
 * Read-only assigned animals for Keeper, enriched with Species Care Template & read-only medical summaries.
 */
export function getKeeperAssignedAnimals(): KeeperAnimalView[] {
  const assigned = getAdminAnimals().filter(
    (a) => !a.archived && a.enclosureId && isEnclosureAssignedToKeeper(a.enclosureId),
  );

  return assigned.map((animal) => {
    const sp =
      findSpeciesRecord(animal.speciesId) || findSpeciesRecord(animal.species);
    const activeCases = vetStore.medicalCases
      .filter(
        (mc) =>
          mc.animalId === animal.id &&
          mc.status !== "Cleared" &&
          mc.status !== "Closed",
      )
      .map((mc) => ({
        id: mc.id,
        status: mc.status,
        priority: mc.priority,
        reportedConcern: mc.reportedConcern,
        diagnosis: mc.diagnosis,
        attendingVet: mc.attendingVet,
        openedAt: mc.openedAt,
      }));

    const activeTreatments = vetStore.treatments
      .filter((tr) => tr.animalId === animal.id && tr.status === "Active")
      .map((tr) => ({
        id: tr.id,
        medication: tr.medicationName,
        dosage: tr.dosage,
        frequency: tr.frequency,
        instructions: tr.instructionsForKeeper || tr.clinicalIndication || "Follow vet schedule.",
        endDate: tr.endDate || "",
      }));

    const recentObservations = vetStore.observationReports
      .filter((obs) => obs.animalId === animal.id)
      .slice(0, 5);

    return {
      id: animal.id,
      name: animal.name || animal.id,
      species: animal.species,
      scientificName: animal.scientificName,
      ageGroup: mapLifeStageToAgeGroup(animal.lifeStage),
      lifeStage: animal.lifeStage,
      sex: animal.sex,
      morph: animal.morph,
      enclosureId: animal.enclosureId,
      enclosureName: animal.enclosureName,
      facilityName: animal.facilityName,
      healthStatus: animal.healthStatus,
      weightKg: animal.weightKg,
      lengthCm: animal.lengthCm,
      image: animal.image,
      careTemplate: sp ? sp.careTemplate : null,
      activeMedicalSummary: activeCases,
      activeTreatments,
      recentObservations,
    };
  });
}

export function submitKeeperAnimalObservation(params: {
  animalId: string;
  concern: string;
  priority?: "High" | "Medium" | "Normal";
  reportedBy?: string;
}):
  | { ok: true; report: ObservationReport }
  | { ok: false; error: string; statusCode?: number } {
  const animal = getAdminAnimals().find((a) => a.id === params.animalId && !a.archived);
  if (!animal) {
    return { ok: false, error: "Animal record not found.", statusCode: 404 };
  }
  if (!animal.enclosureId || !isEnclosureAssignedToKeeper(animal.enclosureId)) {
    return {
      ok: false,
      error: "Forbidden: This animal is not assigned to your enclosures.",
      statusCode: 403,
    };
  }

  const trimmed = params.concern.trim().slice(0, 600);
  if (trimmed.length < 4) {
    return {
      ok: false,
      error: "Please enter a clear observation or health concern.",
      statusCode: 400,
    };
  }

  const priority: "High" | "Medium" | "Normal" =
    params.priority === "High" || params.priority === "Medium"
      ? params.priority
      : "Normal";

  const report: ObservationReport = {
    id: `OBS-${300 + vetStore.observationReports.length + 1}`,
    animalId: animal.id,
    caseId: null,
    concern: trimmed,
    priority,
    reportedByKeeper: normalizeKeeperName(params.reportedBy),
    reportedAt: formatTimestamp(),
    isNew: true,
    status: "Pending Review",
  };

  vetStore.observationReports.unshift(report);
  return { ok: true, report };
}

/**
 * Live Admin monitoring projections for Admin Dashboard, KeeperTasksPage, and InventoryPage.
 */
export function getAdminKeeperTasksFeed() {
  const snap = getKeeperTasksSnapshot({ includeAllEnclosures: true });
  return snap.allTasks.map((t) => ({
    id: t.taskKey,
    title: `${t.title}${t.ageGroup !== "All Ages" ? ` (${t.animalCount})` : ""}`,
    facility: t.facilityName,
    enclosureId: t.enclosureId,
    assignee: t.completedBy || keeperStore.profile.name,
    dueTime: t.completedAt ? `Done · ${t.completedAt}` : t.dueTime,
    priority:
      t.status === "Overdue" || t.category === "Feeding" ? ("High" as const) : ("Normal" as const),
    status:
      t.status === "Completed"
        ? ("Completed" as const)
        : t.status === "Overdue"
          ? ("In Progress" as const)
          : ("Pending" as const),
    completedBy: t.completedBy,
    completedAt: t.completedAt,
    scheduleLabel: t.scheduleLabel,
  }));
}

export function getAdminInventoryAlertsFeed() {
  return keeperStore.inventory
    .filter((item) => item.status === "Low" || item.status === "Critical")
    .map((item) => {
      const pct =
        item.reorderThreshold > 0
          ? Math.min(100, Math.round((item.quantityAvailable / item.reorderThreshold) * 100))
          : 100;
      const mappedCategory: "Feed" | "Medicine" | "Supplies" =
        item.category === "Medicine"
          ? "Medicine"
          : item.category === "Supplies"
            ? "Supplies"
            : "Feed";

      return {
        id: item.id,
        name: item.name,
        category: mappedCategory,
        currentStock: `${item.quantityAvailable} ${item.unit}`,
        threshold: `${item.reorderThreshold} ${item.unit}`,
        percentRemaining: pct,
        facility: item.facility,
        severity: item.status === "Critical" ? ("Critical" as const) : ("Low" as const),
      };
    });
}
