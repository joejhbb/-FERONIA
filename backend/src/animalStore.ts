import { facilityStore, type FacilityAnimalRecord } from "./facilityStore.js";
import { vetStore } from "./vetStore.js";

export type CareTaskFrequency = "Daily" | "Weekly" | "Bi-weekly" | "Monthly";

export interface InventoryItemRecord {
  id: string;
  name: string;
  category: "Feed" | "Supplement";
  defaultUnit: string;
}

export interface SpeciesCareTask {
  id: string;
  label: string;
  frequency: CareTaskFrequency;
}

export interface SpeciesEnclosureConditions {
  temperatureRange: string;
  humidityRange: string;
}

export interface SpeciesFeedingGuideRow {
  ageGroup: "Young" | "Adult";
  foodInventoryId: string;
  foodName: string;
  foodQuantity: string;
  feedingDays: string;
  supplementInventoryId: string | null;
  supplementName: string;
  supplementQuantity: string;
  supplementDays: string;
}

export interface SpeciesCareTemplate {
  careTasks: SpeciesCareTask[];
  enclosureConditions: SpeciesEnclosureConditions;
  feedingGuide: [SpeciesFeedingGuideRow, SpeciesFeedingGuideRow];
}

export interface SpeciesRecord {
  id: string;
  commonName: string;
  scientificName: string;
  idPrefix: string;
  taxonGroup: "Reptile" | "Avian" | "Mammal" | "Amphibian";
  speciesTags: string[];
  defaultImage: string;
  bannerImage?: string;
  defaultMorphs: string[];
  careTemplate: SpeciesCareTemplate;
}

export interface AnimalMeasurementEntry {
  date: string;
  value: number;
  recordedBy?: string;
  note?: string;
}

export interface AnimalMetadataRecord {
  animalId: string;
  speciesId: string;
  scientificName: string;
  acquisitionDate: string;
  source: string;
  birthDate: string;
  morph: string;
  weightKg: number | null;
  lengthCm: number | null;
  weightRecordedAt?: string;
  lengthRecordedAt?: string;
  weightHistory?: AnimalMeasurementEntry[];
  lengthHistory?: AnimalMeasurementEntry[];
  notes?: string;
  motherId?: string;
  fatherId?: string;
  breedingCycleId?: string;
}

export interface AdminAnimalRecord {
  id: string;
  name: string;
  speciesId: string;
  species: string;
  scientificName: string;
  speciesTags: string[];
  sex: "Male" | "Female" | "Unknown";
  morph: string;
  weightKg: number | null;
  lengthCm: number | null;
  weightRecordedAt?: string;
  lengthRecordedAt?: string;
  weightHistory?: AnimalMeasurementEntry[];
  lengthHistory?: AnimalMeasurementEntry[];
  birthDate: string;
  acquisitionDate: string;
  source: string;
  lifeStage: "Juvenile" | "Subadult" | "Adult";
  enclosureId: string | null;
  enclosureName: string | null;
  facilityId: string | null;
  facilityName: string | null;
  locationLabel: string | null;
  assignmentStatus: "Active" | "Unassigned" | "Archived";
  healthStatus: string;
  image: string;
  archived: boolean;
  notes?: string;
  motherId?: string;
  fatherId?: string;
  breedingCycleId?: string;
}

export interface BatchRegisterAnimalEntryInput {
  speciesId: string;
  birthDate: string;
  name?: string;
  morph?: string;
  sex?: "Male" | "Female" | "Unknown";
  weightKg?: number | null;
  lengthCm?: number | null;
  image?: string;
  notes?: string;
  motherId?: string;
  fatherId?: string;
  breedingCycleId?: string;
  enclosureId?: string | null;
}

export interface BatchRegisterAnimalsPayload {
  acquisitionDate: string;
  source: string;
  entries: BatchRegisterAnimalEntryInput[];
}

export const inventoryCatalog: InventoryItemRecord[] = [
  { id: "INV-01", name: "Avian Fortified Pellets", category: "Feed", defaultUnit: "g" },
  { id: "INV-06", name: "Superworms", category: "Feed", defaultUnit: "pcs" },
  { id: "INV-07", name: "Rat (Frozen, Small)", category: "Feed", defaultUnit: "pc" },
  { id: "INV-08", name: "Crickets (Medium)", category: "Feed", defaultUnit: "pcs" },
  { id: "INV-09", name: "Mice (Frozen, Adult)", category: "Feed", defaultUnit: "pc" },
  { id: "INV-10", name: "Rat (Frozen, Medium)", category: "Feed", defaultUnit: "pc" },
  { id: "INV-11", name: "Leafy Greens & Squash Mix", category: "Feed", defaultUnit: "g" },
  { id: "INV-12", name: "Whole Prey (Quail / Poultry)", category: "Feed", defaultUnit: "pc" },
  { id: "INV-13", name: "Forage & Browse Mix", category: "Feed", defaultUnit: "kg" },
  { id: "INV-04", name: "Calcium + D₃", category: "Supplement", defaultUnit: "g" },
  { id: "INV-14", name: "Calcium (No D₃)", category: "Supplement", defaultUnit: "g" },
  { id: "INV-15", name: "Reptile Multivitamin", category: "Supplement", defaultUnit: "g" },
  { id: "INV-16", name: "Avian Multivitamin", category: "Supplement", defaultUnit: "g" },
  { id: "INV-17", name: "Mineral & Trace Mix", category: "Supplement", defaultUnit: "g" },
];

export function getInventoryRecords(category?: "Feed" | "Supplement"): InventoryItemRecord[] {
  if (!category) return inventoryCatalog;
  return inventoryCatalog.filter((item) => item.category === category);
}

const STANDARD_CARE_TASKS: SpeciesCareTask[] = [
  { id: "clean", label: "Clean Enclosure", frequency: "Daily" },
  { id: "water", label: "Provide Water", frequency: "Daily" },
  { id: "conditions", label: "Keep Proper Conditions", frequency: "Daily" },
  { id: "disinfect", label: "Disinfect Enclosure", frequency: "Weekly" },
];

function buildDefaultCareTemplate(
  taxonGroup: SpeciesRecord["taxonGroup"],
): SpeciesCareTemplate {
  if (taxonGroup === "Avian") {
    return {
      careTasks: STANDARD_CARE_TASKS.map((t) => ({ ...t })),
      enclosureConditions: {
        temperatureRange: "24 – 30 °C",
        humidityRange: "55 – 75 %",
      },
      feedingGuide: [
        {
          ageGroup: "Young",
          foodInventoryId: "INV-01",
          foodName: "Avian Fortified Pellets",
          foodQuantity: "80 g",
          feedingDays: "Daily",
          supplementInventoryId: "INV-16",
          supplementName: "Avian Multivitamin",
          supplementQuantity: "1 g",
          supplementDays: "Mon, Thu",
        },
        {
          ageGroup: "Adult",
          foodInventoryId: "INV-12",
          foodName: "Whole Prey (Quail / Poultry)",
          foodQuantity: "1 pc",
          feedingDays: "Mon, Wed, Fri",
          supplementInventoryId: "INV-16",
          supplementName: "Avian Multivitamin",
          supplementQuantity: "1 g",
          supplementDays: "Wed",
        },
      ],
    };
  }
  if (taxonGroup === "Mammal") {
    return {
      careTasks: STANDARD_CARE_TASKS.map((t) => ({ ...t })),
      enclosureConditions: {
        temperatureRange: "23 – 28 °C",
        humidityRange: "60 – 75 %",
      },
      feedingGuide: [
        {
          ageGroup: "Young",
          foodInventoryId: "INV-13",
          foodName: "Forage & Browse Mix",
          foodQuantity: "0.5 kg",
          feedingDays: "Daily",
          supplementInventoryId: "INV-17",
          supplementName: "Mineral & Trace Mix",
          supplementQuantity: "2 g",
          supplementDays: "Tue, Fri",
        },
        {
          ageGroup: "Adult",
          foodInventoryId: "INV-13",
          foodName: "Forage & Browse Mix",
          foodQuantity: "1.5 kg",
          feedingDays: "Daily",
          supplementInventoryId: "INV-17",
          supplementName: "Mineral & Trace Mix",
          supplementQuantity: "3 g",
          supplementDays: "Wed",
        },
      ],
    };
  }
  return {
    careTasks: STANDARD_CARE_TASKS.map((t) => ({ ...t })),
    enclosureConditions: {
      temperatureRange: "28 – 32 °C",
      humidityRange: "40 – 60 %",
    },
    feedingGuide: [
      {
        ageGroup: "Young",
        foodInventoryId: "INV-06",
        foodName: "Superworms",
        foodQuantity: "5 pcs",
        feedingDays: "Mon, Wed, Fri",
        supplementInventoryId: "INV-04",
        supplementName: "Calcium + D₃",
        supplementQuantity: "1 g",
        supplementDays: "Tue, Thu",
      },
      {
        ageGroup: "Adult",
        foodInventoryId: "INV-07",
        foodName: "Rat (Frozen, Small)",
        foodQuantity: "1 pc",
        feedingDays: "Fri",
        supplementInventoryId: "INV-04",
        supplementName: "Calcium + D₃",
        supplementQuantity: "1 g",
        supplementDays: "Wed",
      },
    ],
  };
}

const initialSpeciesDatabase: SpeciesRecord[] = [
  {
    id: "SPC-GCK",
    commonName: "Leopard Gecko",
    scientificName: "Eublepharis macularius",
    idPrefix: "GCK",
    taxonGroup: "Reptile",
    speciesTags: ["Gecko", "Reptile"],
    defaultImage: "/images/animals/animal_leopard_gecko_1797384518618.jpg",
    bannerImage: "/images/facilities/facilities_gecko_banner.jpg",
    defaultMorphs: ["Normal", "Tangerine", "Tremper Albino", "Blizzard", "Mack Snow"],
    careTemplate: {
      careTasks: STANDARD_CARE_TASKS.map((t) => ({ ...t })),
      enclosureConditions: {
        temperatureRange: "28 – 32 °C",
        humidityRange: "40 – 60 %",
      },
      feedingGuide: [
        {
          ageGroup: "Young",
          foodInventoryId: "INV-06",
          foodName: "Superworms",
          foodQuantity: "5 pcs",
          feedingDays: "Mon, Wed, Fri",
          supplementInventoryId: "INV-04",
          supplementName: "Calcium + D₃",
          supplementQuantity: "1 g",
          supplementDays: "Tue, Thu",
        },
        {
          ageGroup: "Adult",
          foodInventoryId: "INV-07",
          foodName: "Rat (Frozen, Small)",
          foodQuantity: "1 pc",
          feedingDays: "Fri",
          supplementInventoryId: "INV-04",
          supplementName: "Calcium + D₃",
          supplementQuantity: "1 g",
          supplementDays: "Wed",
        },
      ],
    },
  },
  {
    id: "SPC-PYT",
    commonName: "Ball Python",
    scientificName: "Python regius",
    idPrefix: "PYT",
    taxonGroup: "Reptile",
    speciesTags: ["Python", "Reptile"],
    defaultImage: "/images/animals/animal_ball_python_1797384519353.jpg",
    defaultMorphs: ["Normal", "Pastel", "Piebald", "Banana", "Clown"],
    careTemplate: {
      careTasks: STANDARD_CARE_TASKS.map((t) => ({ ...t })),
      enclosureConditions: {
        temperatureRange: "26 – 32 °C",
        humidityRange: "55 – 65 %",
      },
      feedingGuide: [
        {
          ageGroup: "Young",
          foodInventoryId: "INV-09",
          foodName: "Mice (Frozen, Adult)",
          foodQuantity: "1 pc",
          feedingDays: "Wed",
          supplementInventoryId: null,
          supplementName: "None",
          supplementQuantity: "—",
          supplementDays: "—",
        },
        {
          ageGroup: "Adult",
          foodInventoryId: "INV-07",
          foodName: "Rat (Frozen, Small)",
          foodQuantity: "1 pc",
          feedingDays: "Fri",
          supplementInventoryId: null,
          supplementName: "None",
          supplementQuantity: "—",
          supplementDays: "—",
        },
      ],
    },
  },
  {
    id: "SPC-DRG",
    commonName: "Bearded Dragon",
    scientificName: "Pogona vitticeps",
    idPrefix: "DRG",
    taxonGroup: "Reptile",
    speciesTags: ["Agamid", "Lizard", "Reptile"],
    defaultImage: "/images/animals/animal_bearded_dragon_1797384519062.jpg",
    defaultMorphs: ["Normal", "Hypo", "Translucent", "Citrus", "Zero"],
    careTemplate: {
      careTasks: STANDARD_CARE_TASKS.map((t) => ({ ...t })),
      enclosureConditions: {
        temperatureRange: "30 – 40 °C",
        humidityRange: "30 – 45 %",
      },
      feedingGuide: [
        {
          ageGroup: "Young",
          foodInventoryId: "INV-08",
          foodName: "Crickets (Medium)",
          foodQuantity: "10 pcs",
          feedingDays: "Mon, Wed, Fri",
          supplementInventoryId: "INV-04",
          supplementName: "Calcium + D₃",
          supplementQuantity: "1 g",
          supplementDays: "Mon, Thu",
        },
        {
          ageGroup: "Adult",
          foodInventoryId: "INV-11",
          foodName: "Leafy Greens & Squash Mix",
          foodQuantity: "60 g",
          feedingDays: "Daily",
          supplementInventoryId: "INV-15",
          supplementName: "Reptile Multivitamin",
          supplementQuantity: "1 g",
          supplementDays: "Tue, Fri",
        },
      ],
    },
  },
  {
    id: "SPC-CRN",
    commonName: "Corn Snake",
    scientificName: "Pantherophis guttatus",
    idPrefix: "CRN",
    taxonGroup: "Reptile",
    speciesTags: ["Colubrid", "Snake", "Reptile"],
    defaultImage: "/images/animals/animal_ball_python_1797384519353.jpg",
    defaultMorphs: ["Normal", "Amelanistic", "Snow", "Anerythristic", "Tessera"],
    careTemplate: {
      careTasks: STANDARD_CARE_TASKS.map((t) => ({ ...t })),
      enclosureConditions: {
        temperatureRange: "24 – 29 °C",
        humidityRange: "45 – 55 %",
      },
      feedingGuide: [
        {
          ageGroup: "Young",
          foodInventoryId: "INV-09",
          foodName: "Mice (Frozen, Adult)",
          foodQuantity: "1 pc",
          feedingDays: "Mon",
          supplementInventoryId: null,
          supplementName: "None",
          supplementQuantity: "—",
          supplementDays: "—",
        },
        {
          ageGroup: "Adult",
          foodInventoryId: "INV-09",
          foodName: "Mice (Frozen, Adult)",
          foodQuantity: "2 pcs",
          feedingDays: "Fri",
          supplementInventoryId: null,
          supplementName: "None",
          supplementQuantity: "—",
          supplementDays: "—",
        },
      ],
    },
  },
  {
    id: "SPC-IGU",
    commonName: "Green Iguana",
    scientificName: "Iguana iguana",
    idPrefix: "IGU",
    taxonGroup: "Reptile",
    speciesTags: ["Iguana", "Reptile"],
    defaultImage: "/images/animals/animal_green_iguana_1797384518731.jpg",
    bannerImage: "/images/admin_welcome_iguana_banner.jpg",
    defaultMorphs: ["Normal", "Albino", "Axanthic", "Blue", "Crimson"],
    careTemplate: {
      careTasks: STANDARD_CARE_TASKS.map((t) => ({ ...t })),
      enclosureConditions: {
        temperatureRange: "26 – 32 °C",
        humidityRange: "65 – 80 %",
      },
      feedingGuide: [
        {
          ageGroup: "Young",
          foodInventoryId: "INV-11",
          foodName: "Leafy Greens & Squash Mix",
          foodQuantity: "120 g",
          feedingDays: "Daily",
          supplementInventoryId: "INV-14",
          supplementName: "Calcium (No D₃)",
          supplementQuantity: "1 g",
          supplementDays: "Mon, Wed, Fri",
        },
        {
          ageGroup: "Adult",
          foodInventoryId: "INV-11",
          foodName: "Leafy Greens & Squash Mix",
          foodQuantity: "250 g",
          feedingDays: "Daily",
          supplementInventoryId: "INV-15",
          supplementName: "Reptile Multivitamin",
          supplementQuantity: "2 g",
          supplementDays: "Tue, Fri",
        },
      ],
    },
  },
  {
    id: "SPC-RPY",
    commonName: "Reticulated Python",
    scientificName: "Malayopython reticulatus",
    idPrefix: "ANM",
    taxonGroup: "Reptile",
    speciesTags: ["Python", "Reptile"],
    defaultImage: "/images/animals/animal_ball_python_1797384519353.jpg",
    defaultMorphs: ["Normal", "Sunfire", "Goldenchild", "Albino"],
    careTemplate: {
      careTasks: STANDARD_CARE_TASKS.map((t) => ({ ...t })),
      enclosureConditions: {
        temperatureRange: "27 – 32 °C",
        humidityRange: "65 – 78 %",
      },
      feedingGuide: [
        {
          ageGroup: "Young",
          foodInventoryId: "INV-10",
          foodName: "Rat (Frozen, Medium)",
          foodQuantity: "1 pc",
          feedingDays: "Fri",
          supplementInventoryId: null,
          supplementName: "None",
          supplementQuantity: "—",
          supplementDays: "—",
        },
        {
          ageGroup: "Adult",
          foodInventoryId: "INV-12",
          foodName: "Whole Prey (Quail / Poultry)",
          foodQuantity: "2 pcs",
          feedingDays: "Fri",
          supplementInventoryId: null,
          supplementName: "None",
          supplementQuantity: "—",
          supplementDays: "—",
        },
      ],
    },
  },
  {
    id: "SPC-MON",
    commonName: "Clouded Monitor Lizard",
    scientificName: "Varanus nebulosus",
    idPrefix: "ANM",
    taxonGroup: "Reptile",
    speciesTags: ["Monitor Lizard", "Lizard", "Reptile"],
    defaultImage: "/images/animals/animal_bearded_dragon_1797384519062.jpg",
    defaultMorphs: ["Normal", "Wild Type"],
    careTemplate: {
      careTasks: STANDARD_CARE_TASKS.map((t) => ({ ...t })),
      enclosureConditions: {
        temperatureRange: "26 – 33 °C",
        humidityRange: "60 – 75 %",
      },
      feedingGuide: [
        {
          ageGroup: "Young",
          foodInventoryId: "INV-06",
          foodName: "Superworms",
          foodQuantity: "8 pcs",
          feedingDays: "Mon, Wed, Fri",
          supplementInventoryId: "INV-04",
          supplementName: "Calcium + D₃",
          supplementQuantity: "1 g",
          supplementDays: "Tue, Thu",
        },
        {
          ageGroup: "Adult",
          foodInventoryId: "INV-07",
          foodName: "Rat (Frozen, Small)",
          foodQuantity: "1 pc",
          feedingDays: "Tue, Fri",
          supplementInventoryId: "INV-15",
          supplementName: "Reptile Multivitamin",
          supplementQuantity: "1 g",
          supplementDays: "Thu",
        },
      ],
    },
  },
  {
    id: "SPC-EAG",
    commonName: "Philippine Eagle",
    scientificName: "Pithecophaga jefferyi",
    idPrefix: "ANM",
    taxonGroup: "Avian",
    speciesTags: ["Avian", "Raptor"],
    defaultImage: "/images/facilities/enclosure_wood_aviary_1797225874488.jpg",
    defaultMorphs: ["Normal"],
    careTemplate: buildDefaultCareTemplate("Avian"),
  },
  {
    id: "SPC-KIT",
    commonName: "Brahminy Kite",
    scientificName: "Haliastur indus",
    idPrefix: "ANM",
    taxonGroup: "Avian",
    speciesTags: ["Avian", "Raptor"],
    defaultImage: "/images/facilities/enclosure_wood_aviary_1797225874488.jpg",
    defaultMorphs: ["Normal"],
    careTemplate: buildDefaultCareTemplate("Avian"),
  },
  {
    id: "SPC-PHZ",
    commonName: "Palawan Peacock-Pheasant",
    scientificName: "Polyplectron napoleonis",
    idPrefix: "ANM",
    taxonGroup: "Avian",
    speciesTags: ["Avian"],
    defaultImage: "/images/facilities/enclosure_wood_aviary_1797225874488.jpg",
    defaultMorphs: ["Normal"],
    careTemplate: buildDefaultCareTemplate("Avian"),
  },
  {
    id: "SPC-TAR",
    commonName: "Philippine Tarsier",
    scientificName: "Carlito syrichta",
    idPrefix: "ANM",
    taxonGroup: "Mammal",
    speciesTags: ["Primate", "Tarsier"],
    defaultImage: "/images/facilities/enclosure_wood_aviary_1797225874488.jpg",
    defaultMorphs: ["Normal"],
    careTemplate: {
      careTasks: STANDARD_CARE_TASKS.map((t) => ({ ...t })),
      enclosureConditions: {
        temperatureRange: "24 – 29 °C",
        humidityRange: "70 – 85 %",
      },
      feedingGuide: [
        {
          ageGroup: "Young",
          foodInventoryId: "INV-08",
          foodName: "Crickets (Medium)",
          foodQuantity: "6 pcs",
          feedingDays: "Daily",
          supplementInventoryId: "INV-17",
          supplementName: "Mineral & Trace Mix",
          supplementQuantity: "0.5 g",
          supplementDays: "Tue, Fri",
        },
        {
          ageGroup: "Adult",
          foodInventoryId: "INV-08",
          foodName: "Crickets (Medium)",
          foodQuantity: "10 pcs",
          feedingDays: "Daily",
          supplementInventoryId: "INV-17",
          supplementName: "Mineral & Trace Mix",
          supplementQuantity: "0.5 g",
          supplementDays: "Wed",
        },
      ],
    },
  },
  {
    id: "SPC-DER",
    commonName: "Visayan Spotted Deer",
    scientificName: "Rusa alfredi",
    idPrefix: "ANM",
    taxonGroup: "Mammal",
    speciesTags: ["Cervid", "Mammal"],
    defaultImage: "/images/facilities/enclosure_wood_aviary_1797225874488.jpg",
    defaultMorphs: ["Normal"],
    careTemplate: buildDefaultCareTemplate("Mammal"),
  },
];

function createSeedMetadata(speciesList: SpeciesRecord[]): Map<string, AnimalMetadataRecord> {
  const map = new Map<string, AnimalMetadataRecord>();
  const byCommonName = new Map(
    speciesList.map((s) => [s.commonName.toLowerCase(), s]),
  );

  const seedOverrides: Record<
    string,
    Partial<Omit<AnimalMetadataRecord, "animalId" | "speciesId" | "scientificName">>
  > = {
    "IGU-001": { morph: "Normal", weightKg: 2.8, lengthCm: 84, birthDate: "2024-03-12", acquisitionDate: "2025-06-10", source: "Breeder" },
    "IGU-002": { morph: "Normal", weightKg: 2.5, lengthCm: 79, birthDate: "2024-03-12", acquisitionDate: "2025-06-10", source: "Breeder" },
    "IGU-003": { morph: "Blue", weightKg: 1.9, lengthCm: 66, birthDate: "2025-01-18", acquisitionDate: "2025-09-02", source: "Breeder" },
    "IGU-004": { morph: "Normal", weightKg: 2.7, lengthCm: 82, birthDate: "2024-05-04", acquisitionDate: "2025-06-10", source: "Breeder" },
    "IGU-005": { morph: "Albino", weightKg: 2.6, lengthCm: 80, birthDate: "2024-07-19", acquisitionDate: "2026-10-12", source: "Breeder" },
    "IGU-006": { morph: "Normal", weightKg: 2.4, lengthCm: 76, birthDate: "2024-07-19", acquisitionDate: "2026-10-12", source: "Breeder" },
    "IGU-007": { morph: "Axanthic", weightKg: 1.8, lengthCm: 64, birthDate: "2025-03-05", acquisitionDate: "2026-11-01", source: "Captive Bred (In-House)" },
    "IGU-008": { morph: "Normal", weightKg: 1.7, lengthCm: 61, birthDate: "2025-03-05", acquisitionDate: "2026-11-01", source: "Captive Bred (In-House)" },
    "IGU-009": { morph: "Normal", weightKg: 2.9, lengthCm: 86, birthDate: "2023-11-15", acquisitionDate: "2025-04-20", source: "Breeder" },
    "IGU-010": { morph: "Crimson", weightKg: 2.1, lengthCm: 70, birthDate: "2025-02-14", acquisitionDate: "2026-01-22", source: "Breeder" },
    "DRG-001": { morph: "Citrus", weightKg: 0.48, lengthCm: 46, birthDate: "2024-04-10", acquisitionDate: "2025-05-12", source: "Breeder" },
    "DRG-002": { morph: "Hypo", weightKg: 0.52, lengthCm: 48, birthDate: "2024-04-10", acquisitionDate: "2025-05-12", source: "Breeder" },
    "DRG-003": { morph: "Normal", weightKg: 0.36, lengthCm: 39, birthDate: "2025-05-21", acquisitionDate: "2026-02-08", source: "Breeder" },
    "DRG-004": { morph: "Zero", weightKg: 0.24, lengthCm: 31, birthDate: "2026-03-05", acquisitionDate: "2026-11-14", source: "Captive Bred (In-House)" },
    "PYT-001": { morph: "Pastel", weightKg: 1.45, lengthCm: 112, birthDate: "2023-08-04", acquisitionDate: "2024-11-18", source: "Breeder" },
    "PYT-002": { morph: "Piebald", weightKg: 1.62, lengthCm: 118, birthDate: "2023-06-15", acquisitionDate: "2024-11-18", source: "Breeder" },
    "PYT-003": { morph: "Normal", weightKg: 0.95, lengthCm: 91, birthDate: "2025-02-10", acquisitionDate: "2026-10-20", source: "Rescue / Confiscation" },
    "GCK-001": { morph: "Tangerine", weightKg: 0.07, lengthCm: 22, birthDate: "2024-08-22", acquisitionDate: "2025-07-04", source: "Breeder" },
    "GCK-002": { morph: "Tremper Albino", weightKg: 0.06, lengthCm: 19, birthDate: "2025-04-18", acquisitionDate: "2026-11-05", source: "Breeder" },
  };

  for (const animal of facilityStore.facilityAnimals) {
    const sp = byCommonName.get(animal.species.toLowerCase()) ?? speciesList[0];
    const override = seedOverrides[animal.id];
    const vetMatch = vetStore.animals.find((v) => v.id === animal.id);
    const acqDate = override?.acquisitionDate ?? "2025-08-15";

    const vetWeights: AnimalMeasurementEntry[] = (vetMatch?.weightHistory ?? []).map((entry) => ({
      date: entry.date,
      value: entry.weightKg,
      recordedBy: entry.recordedBy,
      note: entry.note,
    }));

    const baseWeight = override?.weightKg ?? vetMatch?.currentWeightKg ?? null;
    const weightHistory: AnimalMeasurementEntry[] =
      vetWeights.length > 0
        ? vetWeights
        : baseWeight !== null
          ? [{ date: acqDate, value: baseWeight, recordedBy: "Intake Team", note: "Intake measurement" }]
          : [];
    const latestWeightEntry = weightHistory[weightHistory.length - 1];

    const baseLength = override?.lengthCm ?? null;
    const lengthHistory: AnimalMeasurementEntry[] =
      baseLength !== null
        ? [{ date: acqDate, value: baseLength, recordedBy: "Intake Team", note: "Intake measurement" }]
        : [];
    const latestLengthEntry = lengthHistory[lengthHistory.length - 1];

    map.set(animal.id, {
      animalId: animal.id,
      speciesId: sp.id,
      scientificName: sp.scientificName,
      acquisitionDate: acqDate,
      source: override?.source ?? "Partner Facility Transfer",
      birthDate: override?.birthDate ?? "2023-09-01",
      morph: override?.morph ?? "Normal",
      weightKg: latestWeightEntry?.value ?? baseWeight,
      lengthCm: baseLength,
      weightRecordedAt: latestWeightEntry?.date ?? acqDate,
      lengthRecordedAt: latestLengthEntry?.date ?? acqDate,
      weightHistory,
      lengthHistory,
    });
  }

  return map;
}

export const animalStore = {
  species: [...initialSpeciesDatabase],
  metadata: createSeedMetadata(initialSpeciesDatabase),
};

function shortenFacilityLabel(facilityName: string): string {
  if (facilityName.startsWith("Main Facility")) return "Main Facility";
  if (facilityName.startsWith("Additional Residential Property")) return "Additional Property";
  return facilityName;
}

function deriveLifeStage(birthDate: string): "Juvenile" | "Subadult" | "Adult" {
  const birthMs = Date.parse(birthDate);
  if (!Number.isFinite(birthMs)) return "Adult";
  const ageDays = (Date.now() - birthMs) / (1000 * 60 * 60 * 24);
  if (ageDays < 365) return "Juvenile";
  if (ageDays < 730) return "Subadult";
  return "Adult";
}

function toAdminAnimalRecord(animal: FacilityAnimalRecord): AdminAnimalRecord {
  const speciesMatch =
    animalStore.species.find(
      (s) => s.commonName.toLowerCase() === animal.species.toLowerCase(),
    ) ?? animalStore.species[0];

  const meta = animalStore.metadata.get(animal.id);
  const enc = animal.enclosureId
    ? facilityStore.enclosures.find((e) => e.id === animal.enclosureId) ?? null
    : null;
  const fac = enc
    ? facilityStore.facilities.find((f) => f.id === enc.facilityId) ?? null
    : null;

  const locationLabel =
    enc && fac ? `${shortenFacilityLabel(fac.name)} – ${enc.id}` : enc ? enc.id : null;

  const assignmentStatus: AdminAnimalRecord["assignmentStatus"] = animal.archived
    ? "Archived"
    : enc
      ? "Active"
      : "Unassigned";

  const vetMatch = vetStore.animals.find((v) => v.id === animal.id);
  const vetWeights: AnimalMeasurementEntry[] = (vetMatch?.weightHistory ?? []).map((entry) => ({
    date: entry.date,
    value: entry.weightKg,
    recordedBy: entry.recordedBy,
    note: entry.note,
  }));
  const mergedWeights = vetWeights.length > 0 ? vetWeights : (meta?.weightHistory ?? []);
  const latestWeight = mergedWeights[mergedWeights.length - 1];
  const mergedLengths = meta?.lengthHistory ?? [];
  const latestLength = mergedLengths[mergedLengths.length - 1];

  return {
    id: animal.id,
    name: animal.name === animal.id ? "" : animal.name,
    speciesId: meta?.speciesId ?? speciesMatch.id,
    species: animal.species,
    scientificName: meta?.scientificName ?? speciesMatch.scientificName,
    speciesTags: animal.speciesTags,
    sex: animal.sex,
    morph: meta?.morph ?? "Normal",
    weightKg: latestWeight?.value ?? meta?.weightKg ?? null,
    lengthCm: latestLength?.value ?? meta?.lengthCm ?? null,
    weightRecordedAt: latestWeight?.date ?? meta?.weightRecordedAt ?? meta?.acquisitionDate ?? "",
    lengthRecordedAt: latestLength?.date ?? meta?.lengthRecordedAt ?? meta?.acquisitionDate ?? "",
    weightHistory: mergedWeights,
    lengthHistory: mergedLengths,
    birthDate: meta?.birthDate ?? "",
    acquisitionDate: meta?.acquisitionDate ?? "",
    source: meta?.source ?? "Breeder",
    lifeStage: animal.lifeStage,
    enclosureId: animal.enclosureId,
    enclosureName: enc?.name ?? null,
    facilityId: fac?.id ?? null,
    facilityName: fac?.name ?? null,
    locationLabel,
    assignmentStatus,
    healthStatus: animal.status,
    image: animal.image,
    archived: Boolean(animal.archived),
    notes: meta?.notes,
    motherId: meta?.motherId,
    fatherId: meta?.fatherId,
    breedingCycleId: meta?.breedingCycleId,
  };
}

export function getAdminAnimals(): AdminAnimalRecord[] {
  return facilityStore.facilityAnimals.map(toAdminAnimalRecord);
}

export function getAdminAnimalById(animalId: string): AdminAnimalRecord | null {
  const found = facilityStore.facilityAnimals.find((a) => a.id === animalId);
  return found ? toAdminAnimalRecord(found) : null;
}

function sanitizeCareTemplate(
  raw: Partial<SpeciesCareTemplate> | undefined,
  fallback: SpeciesCareTemplate,
): SpeciesCareTemplate {
  const validFreq = new Set<CareTaskFrequency>(["Daily", "Weekly", "Bi-weekly", "Monthly"]);
  const incomingTasks = Array.isArray(raw?.careTasks)
    ? raw.careTasks
        .map((task, idx) => ({
          id: task?.id?.trim() || `task-${idx + 1}`,
          label: String(task?.label ?? "").trim(),
          frequency: validFreq.has(task?.frequency as CareTaskFrequency)
            ? (task.frequency as CareTaskFrequency)
            : "Daily",
        }))
        .filter((task) => task.label.length > 0)
    : [];

  const careTasks = incomingTasks.length > 0 ? incomingTasks : fallback.careTasks;

  const enclosureConditions: SpeciesEnclosureConditions = {
    temperatureRange:
      raw?.enclosureConditions?.temperatureRange?.trim() ||
      fallback.enclosureConditions.temperatureRange,
    humidityRange:
      raw?.enclosureConditions?.humidityRange?.trim() ||
      fallback.enclosureConditions.humidityRange,
  };

  const feedById = new Map(
    inventoryCatalog.filter((item) => item.category === "Feed").map((item) => [item.id, item]),
  );
  const suppById = new Map(
    inventoryCatalog
      .filter((item) => item.category === "Supplement")
      .map((item) => [item.id, item]),
  );

  const ageGroups: Array<"Young" | "Adult"> = ["Young", "Adult"];
  const feedingGuide = ageGroups.map((group, idx) => {
    const incoming = raw?.feedingGuide?.find((item) => item?.ageGroup === group);
    const base = fallback.feedingGuide[idx];

    const matchedFood =
      (incoming?.foodInventoryId ? feedById.get(incoming.foodInventoryId) : undefined) ??
      feedById.get(base.foodInventoryId);

    const hasSupplementNone =
      incoming &&
      (incoming.supplementInventoryId === null || incoming.supplementInventoryId === "");
    const matchedSupp = hasSupplementNone
      ? null
      : (incoming?.supplementInventoryId
          ? suppById.get(incoming.supplementInventoryId)
          : undefined) ??
        (base.supplementInventoryId ? suppById.get(base.supplementInventoryId) : null);

    return {
      ageGroup: group,
      foodInventoryId: matchedFood?.id ?? base.foodInventoryId,
      foodName: matchedFood?.name ?? base.foodName,
      foodQuantity: incoming?.foodQuantity?.trim() || base.foodQuantity,
      feedingDays: incoming?.feedingDays?.trim() || base.feedingDays,
      supplementInventoryId: matchedSupp ? matchedSupp.id : null,
      supplementName: matchedSupp ? matchedSupp.name : "None",
      supplementQuantity: matchedSupp
        ? incoming?.supplementQuantity?.trim() ||
          (base.supplementQuantity !== "—" ? base.supplementQuantity : "1 g")
        : "—",
      supplementDays: matchedSupp
        ? incoming?.supplementDays?.trim() ||
          (base.supplementDays !== "—" ? base.supplementDays : "Wed")
        : "—",
    };
  }) as [SpeciesFeedingGuideRow, SpeciesFeedingGuideRow];

  return { careTasks, enclosureConditions, feedingGuide };
}

export function addSpeciesInStore(payload: {
  commonName: string;
  scientificName: string;
  taxonGroup?: "Reptile" | "Avian" | "Mammal" | "Amphibian";
  idPrefix?: string;
  defaultImage?: string;
  careTemplate?: Partial<SpeciesCareTemplate>;
}): { ok: true; species: SpeciesRecord } | { ok: false; error: string } {
  const commonName = payload.commonName.trim();
  const scientificName = payload.scientificName.trim();
  if (!commonName || !scientificName) {
    return {
      ok: false,
      error: "Both Common Name and Verified Scientific Name are required.",
    };
  }

  const duplicate = animalStore.species.find(
    (s) =>
      s.commonName.toLowerCase() === commonName.toLowerCase() ||
      s.scientificName.toLowerCase() === scientificName.toLowerCase(),
  );
  if (duplicate) {
    return {
      ok: false,
      error: `Species "${duplicate.commonName}" (${duplicate.scientificName}) already exists in the Species Database.`,
    };
  }

  const cleanedPrefix = (payload.idPrefix ?? commonName.slice(0, 3))
    .replace(/[^a-zA-Z]/g, "")
    .toUpperCase()
    .slice(0, 3)
    .padEnd(3, "X");

  const taxonGroup = payload.taxonGroup ?? "Reptile";
  const defaultImageByTaxon: Record<SpeciesRecord["taxonGroup"], string> = {
    Reptile: "/images/animals/animal_green_iguana_1797384518731.jpg",
    Avian: "/images/facilities/enclosure_wood_aviary_1797225874488.jpg",
    Mammal: "/images/facilities/enclosure_wood_aviary_1797225874488.jpg",
    Amphibian: "/images/animals/animal_leopard_gecko_1797384518618.jpg",
  };

  const created: SpeciesRecord = {
    id: `SPC-${cleanedPrefix}-${animalStore.species.length + 1}`,
    commonName,
    scientificName,
    idPrefix: cleanedPrefix,
    taxonGroup,
    speciesTags: [commonName, taxonGroup],
    defaultImage: payload.defaultImage?.trim() || defaultImageByTaxon[taxonGroup],
    defaultMorphs: ["Normal", "Albino", "Patternless", "Other"],
    careTemplate: sanitizeCareTemplate(
      payload.careTemplate,
      buildDefaultCareTemplate(taxonGroup),
    ),
  };

  animalStore.species.push(created);
  return { ok: true, species: created };
}

export function updateSpeciesCareTemplateInStore(
  speciesId: string,
  updates: {
    taxonGroup?: SpeciesRecord["taxonGroup"];
    defaultImage?: string;
    bannerImage?: string;
    careTemplate?: Partial<SpeciesCareTemplate>;
  },
): { ok: true; species: SpeciesRecord } | { ok: false; error: string } {
  const species = animalStore.species.find((s) => s.id === speciesId);
  if (!species) {
    return { ok: false, error: "Species care template not found." };
  }

  if (
    updates.taxonGroup === "Reptile" ||
    updates.taxonGroup === "Avian" ||
    updates.taxonGroup === "Mammal" ||
    updates.taxonGroup === "Amphibian"
  ) {
    species.taxonGroup = updates.taxonGroup;
  }

  if (updates.defaultImage?.trim()) {
    species.defaultImage = updates.defaultImage.trim();
  }
  if (updates.bannerImage?.trim()) {
    species.bannerImage = updates.bannerImage.trim();
  }
  if (updates.careTemplate) {
    species.careTemplate = sanitizeCareTemplate(updates.careTemplate, species.careTemplate);
  }

  return { ok: true, species };
}

function generateUniqueAnimalId(prefix: string): string {
  const existingIds = new Set<string>([
    ...facilityStore.facilityAnimals.map((a) => a.id.toUpperCase()),
    ...vetStore.animals.map((a) => a.id.toUpperCase()),
    ...Array.from(animalStore.metadata.keys()).map((id) => id.toUpperCase()),
  ]);

  let maxNum = 0;
  for (const id of existingIds) {
    if (id.startsWith(`${prefix}-`)) {
      const numPart = Number(id.slice(prefix.length + 1));
      if (Number.isFinite(numPart)) {
        maxNum = Math.max(maxNum, numPart);
      }
    }
  }

  let nextNum = maxNum + 1;
  let candidate = `${prefix}-${String(nextNum).padStart(3, "0")}`;
  while (existingIds.has(candidate)) {
    nextNum += 1;
    candidate = `${prefix}-${String(nextNum).padStart(3, "0")}`;
  }
  return candidate;
}

export function registerAnimalBatchInStore(
  payload: BatchRegisterAnimalsPayload,
): { ok: true; animals: AdminAnimalRecord[] } | { ok: false; error: string } {
  const acquisitionDate = payload.acquisitionDate?.trim();
  const source = payload.source?.trim();

  if (!acquisitionDate) {
    return { ok: false, error: "Acquisition Date is required." };
  }
  if (!source) {
    return { ok: false, error: "Source / Origin is required." };
  }
  if (!Array.isArray(payload.entries) || payload.entries.length === 0) {
    return { ok: false, error: "Add at least one animal entry to register." };
  }

  const prepared: Array<{
    species: SpeciesRecord;
    birthDate: string;
    name: string;
    morph: string;
    sex: "Male" | "Female" | "Unknown";
    weightKg: number | null;
    lengthCm: number | null;
    image: string;
    notes?: string;
    motherId?: string;
    fatherId?: string;
    breedingCycleId?: string;
    enclosureId: string | null;
  }> = [];

  for (let i = 0; i < payload.entries.length; i += 1) {
    const entry = payload.entries[i];
    const species = animalStore.species.find((s) => s.id === entry.speciesId);
    if (!species) {
      return {
        ok: false,
        error: `Entry #${i + 1} must select a valid species from the Species Database.`,
      };
    }
    const birthDate = entry.birthDate?.trim();
    if (!birthDate) {
      return {
        ok: false,
        error: `Entry #${i + 1} requires a Birth / Hatch Date.`,
      };
    }

    const weightVal =
      entry.weightKg !== null && entry.weightKg !== undefined && Number.isFinite(Number(entry.weightKg))
        ? Number(entry.weightKg)
        : null;
    if (weightVal !== null && weightVal < 0) {
      return { ok: false, error: `Entry #${i + 1} weight cannot be negative.` };
    }

    const lengthVal =
      entry.lengthCm !== null && entry.lengthCm !== undefined && Number.isFinite(Number(entry.lengthCm))
        ? Number(entry.lengthCm)
        : null;
    if (lengthVal !== null && lengthVal < 0) {
      return { ok: false, error: `Entry #${i + 1} length cannot be negative.` };
    }

    const sex: "Male" | "Female" | "Unknown" =
      entry.sex === "Male" || entry.sex === "Female" ? entry.sex : "Unknown";

    prepared.push({
      species,
      birthDate,
      name: entry.name?.trim() || "",
      morph: entry.morph?.trim() || "Normal",
      sex,
      weightKg: weightVal,
      lengthCm: lengthVal,
      image: entry.image?.trim() || species.defaultImage,
      notes: entry.notes?.trim() || undefined,
      motherId: entry.motherId?.trim() || undefined,
      fatherId: entry.fatherId?.trim() || undefined,
      breedingCycleId: entry.breedingCycleId?.trim() || undefined,
      enclosureId: entry.enclosureId ?? null,
    });
  }

  const createdRecords: AdminAnimalRecord[] = [];

  for (const item of prepared) {
    const generatedId = generateUniqueAnimalId(item.species.idPrefix);
    const displayName = item.name || generatedId;
    const lifeStage = deriveLifeStage(item.birthDate);

    const facilityAnimal: FacilityAnimalRecord = {
      id: generatedId,
      name: displayName,
      species: item.species.commonName,
      speciesTags: [...item.species.speciesTags],
      sex: item.sex,
      lifeStage,
      enclosureId: item.enclosureId,
      status: "Healthy",
      image: item.image,
      archived: false,
    };

    facilityStore.facilityAnimals.unshift(facilityAnimal);

    animalStore.metadata.set(generatedId, {
      animalId: generatedId,
      speciesId: item.species.id,
      scientificName: item.species.scientificName,
      acquisitionDate,
      source,
      birthDate: item.birthDate,
      morph: item.morph,
      weightKg: item.weightKg,
      lengthCm: item.lengthCm,
      weightRecordedAt: item.weightKg !== null ? acquisitionDate : undefined,
      lengthRecordedAt: item.lengthCm !== null ? acquisitionDate : undefined,
      weightHistory:
        item.weightKg !== null
          ? [{ date: acquisitionDate, value: item.weightKg, recordedBy: "Facility Admin", note: "Initial registration" }]
          : [],
      lengthHistory:
        item.lengthCm !== null
          ? [{ date: acquisitionDate, value: item.lengthCm, recordedBy: "Facility Admin", note: "Initial registration" }]
          : [],
      notes: item.notes,
      motherId: item.motherId,
      fatherId: item.fatherId,
      breedingCycleId: item.breedingCycleId,
    });

    createdRecords.push(toAdminAnimalRecord(facilityAnimal));
  }

  return { ok: true, animals: createdRecords };
}

export function updateAdminAnimalInStore(
  animalId: string,
  updates: {
    name?: string;
    morph?: string;
    sex?: "Male" | "Female" | "Unknown";
    weightKg?: number | null;
    lengthCm?: number | null;
    birthDate?: string;
    acquisitionDate?: string;
    source?: string;
    image?: string;
    notes?: string;
    archived?: boolean;
  },
): { ok: true; animal: AdminAnimalRecord } | { ok: false; error: string } {
  const animal = facilityStore.facilityAnimals.find((a) => a.id === animalId);
  if (!animal) {
    return { ok: false, error: "Animal record not found." };
  }

  if (updates.name !== undefined) {
    animal.name = updates.name.trim() || animal.id;
  }
  if (updates.sex === "Male" || updates.sex === "Female" || updates.sex === "Unknown") {
    animal.sex = updates.sex;
  }
  if (updates.image !== undefined && updates.image.trim()) {
    animal.image = updates.image.trim();
  }
  if (updates.archived !== undefined) {
    animal.archived = Boolean(updates.archived);
  }

  const existingMeta = animalStore.metadata.get(animalId);
  const speciesMatch =
    animalStore.species.find(
      (s) => s.commonName.toLowerCase() === animal.species.toLowerCase(),
    ) ?? animalStore.species[0];

  const todayDate = new Date().toISOString().slice(0, 10);
  const nextWeightKg =
    updates.weightKg !== undefined
      ? updates.weightKg !== null && Number.isFinite(Number(updates.weightKg))
        ? Number(updates.weightKg)
        : null
      : existingMeta?.weightKg ?? null;

  const nextLengthCm =
    updates.lengthCm !== undefined
      ? updates.lengthCm !== null && Number.isFinite(Number(updates.lengthCm))
        ? Number(updates.lengthCm)
        : null
      : existingMeta?.lengthCm ?? null;

  const prevWeights = [...(existingMeta?.weightHistory ?? [])];
  let nextWeightRecordedAt = existingMeta?.weightRecordedAt;
  if (nextWeightKg !== null && nextWeightKg !== existingMeta?.weightKg) {
    if (
      prevWeights.length === 0 &&
      existingMeta?.weightKg !== null &&
      existingMeta?.weightKg !== undefined
    ) {
      prevWeights.push({
        date: existingMeta.weightRecordedAt || existingMeta.acquisitionDate || todayDate,
        value: existingMeta.weightKg,
        recordedBy: "Registry",
        note: "Initial record",
      });
    }
    prevWeights.push({
      date: todayDate,
      value: nextWeightKg,
      recordedBy: "Facility Admin",
      note: "Profile update",
    });
    nextWeightRecordedAt = todayDate;

    const vetAnimal = vetStore.animals.find((v) => v.id === animalId);
    if (vetAnimal) {
      vetAnimal.currentWeightKg = nextWeightKg;
      vetAnimal.weightRecordedAt = todayDate;
      vetAnimal.weightHistory = [
        ...(vetAnimal.weightHistory ?? []),
        {
          date: todayDate,
          weightKg: nextWeightKg,
          recordedBy: "Facility Admin",
          note: "Profile update",
        },
      ];
    }
  }

  const prevLengths = [...(existingMeta?.lengthHistory ?? [])];
  let nextLengthRecordedAt = existingMeta?.lengthRecordedAt;
  if (nextLengthCm !== null && nextLengthCm !== existingMeta?.lengthCm) {
    if (
      prevLengths.length === 0 &&
      existingMeta?.lengthCm !== null &&
      existingMeta?.lengthCm !== undefined
    ) {
      prevLengths.push({
        date: existingMeta.lengthRecordedAt || existingMeta.acquisitionDate || todayDate,
        value: existingMeta.lengthCm,
        recordedBy: "Registry",
        note: "Initial record",
      });
    }
    prevLengths.push({
      date: todayDate,
      value: nextLengthCm,
      recordedBy: "Facility Admin",
      note: "Profile update",
    });
    nextLengthRecordedAt = todayDate;
  }

  const nextMeta: AnimalMetadataRecord = {
    animalId,
    speciesId: existingMeta?.speciesId ?? speciesMatch.id,
    scientificName: existingMeta?.scientificName ?? speciesMatch.scientificName,
    acquisitionDate: updates.acquisitionDate?.trim() || existingMeta?.acquisitionDate || "",
    source: updates.source?.trim() || existingMeta?.source || "Breeder",
    birthDate: updates.birthDate?.trim() || existingMeta?.birthDate || "",
    morph: updates.morph !== undefined ? updates.morph.trim() || "Normal" : existingMeta?.morph ?? "Normal",
    weightKg: nextWeightKg,
    lengthCm: nextLengthCm,
    weightRecordedAt: nextWeightRecordedAt,
    lengthRecordedAt: nextLengthRecordedAt,
    weightHistory: prevWeights,
    lengthHistory: prevLengths,
    notes: updates.notes !== undefined ? updates.notes.trim() : existingMeta?.notes,
    motherId: existingMeta?.motherId,
    fatherId: existingMeta?.fatherId,
    breedingCycleId: existingMeta?.breedingCycleId,
  };

  if (nextMeta.birthDate) {
    animal.lifeStage = deriveLifeStage(nextMeta.birthDate);
  }

  animalStore.metadata.set(animalId, nextMeta);
  return { ok: true, animal: toAdminAnimalRecord(animal) };
}
