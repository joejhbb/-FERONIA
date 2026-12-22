import { vetStore } from "./vetStore.js";

export type FacilityStatus = "Active" | "Maintenance";
export type EnclosureOperationalStatus = "Active" | "Maintenance" | "Inactive";
export type EnclosureCondition = "Good" | "Needs Attention" | "Requires Repair";
export type EnclosureType = "Terrestrial" | "Arboreal" | "Aquatic" | "Semi-Aquatic" | "Aviary" | "Mixed";

export interface FacilityRecord {
  id: string;
  name: string;
  shortDescription: string;
  address?: string;
  image: string;
  status: FacilityStatus;
  createdAt: string;
}

export interface EnclosureRecord {
  id: string;
  facilityId: string;
  name: string;
  enclosureType: EnclosureType;
  compatibleSpecies: string[];
  capacity: number;
  environmentalRequirements: string;
  operationalStatus: EnclosureOperationalStatus;
  condition: EnclosureCondition;
  lastInspectionDate: string;
  nextInspectionDate: string;
  image: string;
}

export interface InspectionRecord {
  id: string;
  enclosureId: string;
  inspectionDate: string;
  condition: EnclosureCondition;
  findings: string;
  actionTaken: string;
  inspectedBy: string;
  nextInspectionDate?: string;
}

export interface FacilityAnimalRecord {
  id: string;
  name: string;
  species: string;
  speciesTags: string[];
  sex: "Male" | "Female" | "Unknown";
  lifeStage: "Juvenile" | "Subadult" | "Adult";
  enclosureId: string | null;
  status: string;
  image: string;
  archived?: boolean;
}

export interface AnimalMovementRecord {
  id: string;
  animalId: string;
  animalName: string;
  species: string;
  fromFacilityId: string | null;
  fromFacilityName: string;
  fromEnclosureId: string | null;
  fromEnclosureName: string;
  toFacilityId: string;
  toFacilityName: string;
  toEnclosureId: string;
  toEnclosureName: string;
  movedAt: string;
  movedBy: string;
  reason: string;
}

export interface EnrichedFacility extends FacilityRecord {
  totalAnimals: number;
  totalEnclosures: number;
  totalCapacity: number;
  occupancyPercent: number;
}

export interface EnrichedEnclosure extends EnclosureRecord {
  facilityName: string;
  assignedCount: number;
  availableSlots: number;
  occupancyPercent: number;
  assignedAnimalIds: string[];
}

function getLocalISO(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isAnimalCompatibleWithEnclosure(
  animal: FacilityAnimalRecord,
  enclosure: EnclosureRecord,
): boolean {
  if (enclosure.compatibleSpecies.length === 0) return true;
  const targets = enclosure.compatibleSpecies.map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (targets.includes("all") || targets.includes("mixed")) return true;

  const animalTerms = [
    animal.species.toLowerCase(),
    ...animal.speciesTags.map((t) => t.toLowerCase()),
  ];

  return targets.some((target) =>
    animalTerms.some((term) => term.includes(target) || target.includes(term)),
  );
}

function createInitialFacilityStore() {
  const threeDaysAgo = getLocalISO(-3);
  const fiveDaysAgo = getLocalISO(-5);
  const tenDaysAgo = getLocalISO(-10);
  const inFourDays = getLocalISO(4);
  const inSevenDays = getLocalISO(7);

  const facilities: FacilityRecord[] = [
    {
      id: "FAC-01",
      name: "Main Facility – Owner's Residence",
      shortDescription: "Owner's Residence",
      address: "Main Sanctuary Compound",
      image: "/images/facilities/facility_main_residence_1797225873393.jpg",
      status: "Active",
      createdAt: tenDaysAgo,
    },
    {
      id: "FAC-02",
      name: "Front Store",
      shortDescription: "Display & Intake Sanctuary",
      address: "Front Pavilion Wing",
      image: "/images/facilities/facility_front_store_1797225873455.jpg",
      status: "Active",
      createdAt: tenDaysAgo,
    },
    {
      id: "FAC-03",
      name: "Additional Residential Property – For Larger Reptiles",
      shortDescription: "For Larger Reptiles",
      address: "Annex Reptile Grounds",
      image: "/images/facilities/facility_reptile_annex_1797225873638.jpg",
      status: "Active",
      createdAt: tenDaysAgo,
    },
  ];

  const enclosures: EnclosureRecord[] = [
    {
      id: "ENC-001",
      facilityId: "FAC-01",
      name: "Iguana Enclosure",
      enclosureType: "Terrestrial",
      compatibleSpecies: ["Iguana", "Green Iguana"],
      capacity: 6,
      environmentalRequirements: "26–32°C | 60–80% RH",
      operationalStatus: "Active",
      condition: "Good",
      lastInspectionDate: threeDaysAgo,
      nextInspectionDate: inFourDays,
      image: "/images/facilities/enclosure_iguana_habitat_1797225873453.jpg",
    },
    {
      id: "ENC-002",
      facilityId: "FAC-01",
      name: "Bearded Dragon Enclosure",
      enclosureType: "Terrestrial",
      compatibleSpecies: ["Bearded Dragon", "Agamid", "Lizard"],
      capacity: 4,
      environmentalRequirements: "28–38°C | 30–40% RH",
      operationalStatus: "Active",
      condition: "Good",
      lastInspectionDate: fiveDaysAgo,
      nextInspectionDate: inFourDays,
      image: "/images/facilities/enclosure_wood_aviary_1797225874488.jpg",
    },
    {
      id: "ENC-003",
      facilityId: "FAC-01",
      name: "Ball Python Enclosure",
      enclosureType: "Terrestrial",
      compatibleSpecies: ["Ball Python", "Python"],
      capacity: 2,
      environmentalRequirements: "26–31°C | 55–65% RH",
      operationalStatus: "Maintenance",
      condition: "Needs Attention",
      lastInspectionDate: threeDaysAgo,
      nextInspectionDate: inSevenDays,
      image: "/images/facilities/enclosure_python_hide_1797225874573.jpg",
    },
    {
      id: "ENC-004",
      facilityId: "FAC-01",
      name: "Canopy Raptor Aviary",
      enclosureType: "Aviary",
      compatibleSpecies: ["Philippine Eagle", "Brahminy Kite", "Raptor", "Avian"],
      capacity: 6,
      environmentalRequirements: "22–28°C | 55–70% RH",
      operationalStatus: "Active",
      condition: "Good",
      lastInspectionDate: fiveDaysAgo,
      nextInspectionDate: inFourDays,
      image: "/images/facilities/enclosure_wood_aviary_1797225874488.jpg",
    },
    {
      id: "ENC-005",
      facilityId: "FAC-02",
      name: "Front Iguana & Gecko Terrarium",
      enclosureType: "Arboreal",
      compatibleSpecies: ["Iguana", "Green Iguana", "Gecko"],
      capacity: 6,
      environmentalRequirements: "26–31°C | 65–75% RH",
      operationalStatus: "Active",
      condition: "Good",
      lastInspectionDate: threeDaysAgo,
      nextInspectionDate: inFourDays,
      image: "/images/facilities/enclosure_iguana_habitat_1797225873453.jpg",
    },
    {
      id: "ENC-006",
      facilityId: "FAC-02",
      name: "Primate & Nocturnal Pavilion",
      enclosureType: "Arboreal",
      compatibleSpecies: ["Philippine Tarsier", "Tarsier", "Primate", "Palawan Peacock-Pheasant"],
      capacity: 6,
      environmentalRequirements: "24–27°C | 65–75% RH",
      operationalStatus: "Active",
      condition: "Good",
      lastInspectionDate: fiveDaysAgo,
      nextInspectionDate: inSevenDays,
      image: "/images/facilities/enclosure_wood_aviary_1797225874488.jpg",
    },
    {
      id: "ENC-007",
      facilityId: "FAC-03",
      name: "Large Constrictor Vivarium",
      enclosureType: "Terrestrial",
      compatibleSpecies: ["Reticulated Python", "Ball Python", "Python"],
      capacity: 5,
      environmentalRequirements: "27–32°C | 65–78% RH",
      operationalStatus: "Active",
      condition: "Good",
      lastInspectionDate: threeDaysAgo,
      nextInspectionDate: inFourDays,
      image: "/images/facilities/enclosure_python_hide_1797225874573.jpg",
    },
    {
      id: "ENC-008",
      facilityId: "FAC-03",
      name: "Monitor Lizard & Cervid Paddock",
      enclosureType: "Semi-Aquatic",
      compatibleSpecies: ["Clouded Monitor Lizard", "Monitor Lizard", "Visayan Spotted Deer", "Lizard"],
      capacity: 6,
      environmentalRequirements: "25–33°C | 60–75% RH",
      operationalStatus: "Active",
      condition: "Good",
      lastInspectionDate: fiveDaysAgo,
      nextInspectionDate: inSevenDays,
      image: "/images/facilities/enclosure_wood_aviary_1797225874488.jpg",
    },
  ];

  const facilityAnimals: FacilityAnimalRecord[] = [
    // Assigned Iguanas (4/6 inside ENC-001)
    {
      id: "IGU-001",
      name: "Verde",
      species: "Green Iguana",
      speciesTags: ["Iguana", "Reptile"],
      sex: "Male",
      lifeStage: "Adult",
      enclosureId: "ENC-001",
      status: "Healthy",
      image: "/images/animals/animal_green_iguana_1797384518731.jpg",
    },
    {
      id: "IGU-002",
      name: "Solana",
      species: "Green Iguana",
      speciesTags: ["Iguana", "Reptile"],
      sex: "Female",
      lifeStage: "Adult",
      enclosureId: "ENC-001",
      status: "Healthy",
      image: "/images/animals/animal_green_iguana_1797384518731.jpg",
    },
    {
      id: "IGU-003",
      name: "Kiko",
      species: "Green Iguana",
      speciesTags: ["Iguana", "Reptile"],
      sex: "Male",
      lifeStage: "Subadult",
      enclosureId: "ENC-001",
      status: "Healthy",
      image: "/images/animals/animal_green_iguana_1797384518731.jpg",
    },
    {
      id: "IGU-004",
      name: "Liana",
      species: "Green Iguana",
      speciesTags: ["Iguana", "Reptile"],
      sex: "Female",
      lifeStage: "Adult",
      enclosureId: "ENC-001",
      status: "Healthy",
      image: "/images/animals/animal_green_iguana_1797384518731.jpg",
    },
    // Unassigned compatible Green Iguanas ready for assignment in ENC-001 / ENC-005
    {
      id: "IGU-005",
      name: "Zoro",
      species: "Green Iguana",
      speciesTags: ["Iguana", "Reptile"],
      sex: "Male",
      lifeStage: "Adult",
      enclosureId: null,
      status: "Healthy",
      image: "/images/animals/animal_green_iguana_1797384518731.jpg",
    },
    {
      id: "IGU-006",
      name: "Nala",
      species: "Green Iguana",
      speciesTags: ["Iguana", "Reptile"],
      sex: "Female",
      lifeStage: "Adult",
      enclosureId: null,
      status: "Healthy",
      image: "/images/animals/animal_green_iguana_1797384518731.jpg",
    },
    {
      id: "IGU-007",
      name: "Draco",
      species: "Green Iguana",
      speciesTags: ["Iguana", "Reptile"],
      sex: "Male",
      lifeStage: "Subadult",
      enclosureId: null,
      status: "Healthy",
      image: "/images/animals/animal_green_iguana_1797384518731.jpg",
    },
    {
      id: "IGU-008",
      name: "Mira",
      species: "Green Iguana",
      speciesTags: ["Iguana", "Reptile"],
      sex: "Female",
      lifeStage: "Subadult",
      enclosureId: null,
      status: "Healthy",
      image: "/images/animals/animal_green_iguana_1797384518731.jpg",
    },
    // Assigned & unassigned Bearded Dragons (3/4 in ENC-002)
    {
      id: "DRG-001",
      name: "Amber",
      species: "Bearded Dragon",
      speciesTags: ["Agamid", "Lizard", "Reptile"],
      sex: "Female",
      lifeStage: "Adult",
      enclosureId: "ENC-002",
      status: "Healthy",
      image: "/images/animals/animal_bearded_dragon_1797384519062.jpg",
    },
    {
      id: "DRG-002",
      name: "Spike",
      species: "Bearded Dragon",
      speciesTags: ["Agamid", "Lizard", "Reptile"],
      sex: "Male",
      lifeStage: "Adult",
      enclosureId: "ENC-002",
      status: "Healthy",
      image: "/images/animals/animal_bearded_dragon_1797384519062.jpg",
    },
    {
      id: "DRG-003",
      name: "Sunny",
      species: "Bearded Dragon",
      speciesTags: ["Agamid", "Lizard", "Reptile"],
      sex: "Female",
      lifeStage: "Subadult",
      enclosureId: "ENC-002",
      status: "Healthy",
      image: "/images/animals/animal_bearded_dragon_1797384519062.jpg",
    },
    {
      id: "DRG-004",
      name: "Cinder",
      species: "Bearded Dragon",
      speciesTags: ["Agamid", "Lizard", "Reptile"],
      sex: "Male",
      lifeStage: "Juvenile",
      enclosureId: null,
      status: "Healthy",
      image: "/images/animals/animal_bearded_dragon_1797384519062.jpg",
    },
    // Assigned Ball Pythons (2/2 in ENC-003) + 1 unassigned Python
    {
      id: "PYT-001",
      name: "Onyx",
      species: "Ball Python",
      speciesTags: ["Python", "Reptile"],
      sex: "Male",
      lifeStage: "Adult",
      enclosureId: "ENC-003",
      status: "Healthy",
      image: "/images/animals/animal_ball_python_1797384519353.jpg",
    },
    {
      id: "PYT-002",
      name: "Sable",
      species: "Ball Python",
      speciesTags: ["Python", "Reptile"],
      sex: "Female",
      lifeStage: "Adult",
      enclosureId: "ENC-003",
      status: "Healthy",
      image: "/images/animals/animal_ball_python_1797384519353.jpg",
    },
    {
      id: "PYT-003",
      name: "Mocha",
      species: "Ball Python",
      speciesTags: ["Python", "Reptile"],
      sex: "Female",
      lifeStage: "Subadult",
      enclosureId: null,
      status: "Healthy",
      image: "/images/animals/animal_ball_python_1797384519353.jpg",
    },
    // Front store animals (ENC-005)
    {
      id: "IGU-009",
      name: "Jade",
      species: "Green Iguana",
      speciesTags: ["Iguana", "Reptile"],
      sex: "Female",
      lifeStage: "Adult",
      enclosureId: "ENC-005",
      status: "Healthy",
      image: "/images/animals/animal_green_iguana_1797384518731.jpg",
    },
    {
      id: "IGU-010",
      name: "Echo",
      species: "Green Iguana",
      speciesTags: ["Iguana", "Reptile"],
      sex: "Male",
      lifeStage: "Subadult",
      enclosureId: "ENC-005",
      status: "Healthy",
      image: "/images/animals/animal_green_iguana_1797384518731.jpg",
    },
    {
      id: "GCK-001",
      name: "Pip",
      species: "Leopard Gecko",
      speciesTags: ["Gecko", "Reptile"],
      sex: "Female",
      lifeStage: "Adult",
      enclosureId: "ENC-005",
      status: "Healthy",
      image: "/images/animals/animal_leopard_gecko_1797384518618.jpg",
    },
    {
      id: "GCK-002",
      name: "Spot",
      species: "Leopard Gecko",
      speciesTags: ["Gecko", "Reptile"],
      sex: "Male",
      lifeStage: "Subadult",
      enclosureId: null,
      status: "Healthy",
      image: "/images/animals/animal_leopard_gecko_1797384518618.jpg",
    },
    // Core sanctuary clinical registry animals mirrored into facility enclosures
    {
      id: "ANM-089",
      name: "Haribon",
      species: "Philippine Eagle",
      speciesTags: ["Avian", "Raptor"],
      sex: "Male",
      lifeStage: "Adult",
      enclosureId: "ENC-004",
      status: "Healthy",
      image:
        vetStore.animals.find((a) => a.id === "ANM-089")?.image ??
        "/images/facilities/enclosure_wood_aviary_1797225874488.jpg",
    },
    {
      id: "ANM-112",
      name: "Maya",
      species: "Brahminy Kite",
      speciesTags: ["Avian", "Raptor"],
      sex: "Female",
      lifeStage: "Adult",
      enclosureId: "ENC-004",
      status: "Healthy",
      image:
        vetStore.animals.find((a) => a.id === "ANM-112")?.image ??
        "/images/facilities/enclosure_wood_aviary_1797225874488.jpg",
    },
    {
      id: "ANM-104",
      name: "Tala",
      species: "Philippine Tarsier",
      speciesTags: ["Primate", "Tarsier"],
      sex: "Female",
      lifeStage: "Adult",
      enclosureId: "ENC-006",
      status: "Under Treatment",
      image:
        vetStore.animals.find((a) => a.id === "ANM-104")?.image ??
        "/images/facilities/enclosure_wood_aviary_1797225874488.jpg",
    },
    {
      id: "ANM-101",
      name: "Sari",
      species: "Palawan Peacock-Pheasant",
      speciesTags: ["Avian"],
      sex: "Female",
      lifeStage: "Adult",
      enclosureId: "ENC-006",
      status: "Quarantine",
      image:
        vetStore.animals.find((a) => a.id === "ANM-101")?.image ??
        "/images/facilities/enclosure_wood_aviary_1797225874488.jpg",
    },
    {
      id: "ANM-092",
      name: "Kala",
      species: "Reticulated Python",
      speciesTags: ["Python", "Reptile"],
      sex: "Female",
      lifeStage: "Adult",
      enclosureId: "ENC-007",
      status: "Under Observation",
      image:
        vetStore.animals.find((a) => a.id === "ANM-092")?.image ??
        "/images/facilities/enclosure_python_hide_1797225874573.jpg",
    },
    {
      id: "ANM-095",
      name: "Bantay",
      species: "Visayan Spotted Deer",
      speciesTags: ["Cervid", "Mammal"],
      sex: "Male",
      lifeStage: "Adult",
      enclosureId: "ENC-008",
      status: "Healthy",
      image:
        vetStore.animals.find((a) => a.id === "ANM-095")?.image ??
        "/images/facilities/enclosure_wood_aviary_1797225874488.jpg",
    },
    {
      id: "ANM-108",
      name: "Rajah",
      species: "Clouded Monitor Lizard",
      speciesTags: ["Monitor Lizard", "Lizard", "Reptile"],
      sex: "Male",
      lifeStage: "Adult",
      enclosureId: null,
      status: "Injured",
      image:
        vetStore.animals.find((a) => a.id === "ANM-108")?.image ??
        "/images/facilities/enclosure_wood_aviary_1797225874488.jpg",
    },
  ];

  const inspections: InspectionRecord[] = [
    {
      id: "INS-101",
      enclosureId: "ENC-001",
      inspectionDate: threeDaysAgo,
      condition: "Good",
      findings: "UVB basking zone reading 31°C; humidity steady at 72% RH; perches secure.",
      actionTaken: "Mist nozzles wiped and calcium tray refreshed.",
      inspectedBy: "Keeper M. Santos",
      nextInspectionDate: inFourDays,
    },
    {
      id: "INS-102",
      enclosureId: "ENC-001",
      inspectionDate: tenDaysAgo,
      condition: "Good",
      findings: "Glass door seals intact; substrate clean with zero mold.",
      actionTaken: "Routine bi-weekly enrichment branch swap completed.",
      inspectedBy: "Facility Admin",
      nextInspectionDate: threeDaysAgo,
    },
    {
      id: "INS-103",
      enclosureId: "ENC-002",
      inspectionDate: fiveDaysAgo,
      condition: "Good",
      findings: "Basking rock surface at 36°C; dry substrate depth within spec.",
      actionTaken: "Replaced ceramic heat emitter bulb on east fixture.",
      inspectedBy: "Keeper R. Alvarez",
      nextInspectionDate: inFourDays,
    },
    {
      id: "INS-104",
      enclosureId: "ENC-003",
      inspectionDate: threeDaysAgo,
      condition: "Needs Attention",
      findings: "Hygrometer probe drift detected (-6% variance) during morning log.",
      actionTaken: "Flagged enclosure for sensor calibration maintenance.",
      inspectedBy: "Keeper R. Alvarez",
      nextInspectionDate: inSevenDays,
    },
  ];

  const movementHistory: AnimalMovementRecord[] = [
    {
      id: "MOV-101",
      animalId: "IGU-009",
      animalName: "Jade",
      species: "Green Iguana",
      fromFacilityId: "FAC-01",
      fromFacilityName: "Main Facility – Owner's Residence",
      fromEnclosureId: "ENC-001",
      fromEnclosureName: "Iguana Enclosure",
      toFacilityId: "FAC-02",
      toFacilityName: "Front Store",
      toEnclosureId: "ENC-005",
      toEnclosureName: "Front Iguana & Gecko Terrarium",
      movedAt: `${fiveDaysAgo} 02:15 PM`,
      movedBy: "Facility Admin",
      reason: "Balanced habitat occupancy and public display rotation.",
    },
  ];

  return {
    facilities,
    enclosures,
    facilityAnimals,
    inspections,
    movementHistory,
  };
}

export const facilityStore = createInitialFacilityStore();

export function getEnrichedFacilities(): EnrichedFacility[] {
  return facilityStore.facilities.map((facility) => {
    const facilityEnclosures = facilityStore.enclosures.filter(
      (e) => e.facilityId === facility.id,
    );
    const encIds = new Set(facilityEnclosures.map((e) => e.id));
    const assignedAnimals = facilityStore.facilityAnimals.filter(
      (a) => !a.archived && a.enclosureId && encIds.has(a.enclosureId),
    );
    const totalCapacity = facilityEnclosures.reduce((sum, e) => sum + e.capacity, 0);
    const totalAnimals = assignedAnimals.length;
    const occupancyPercent =
      totalCapacity > 0 ? Math.min(100, Math.round((totalAnimals / totalCapacity) * 100)) : 0;

    return {
      ...facility,
      totalAnimals,
      totalEnclosures: facilityEnclosures.length,
      totalCapacity,
      occupancyPercent,
    };
  });
}

export function getEnrichedEnclosures(facilityId?: string): EnrichedEnclosure[] {
  const facilityMap = new Map(facilityStore.facilities.map((f) => [f.id, f.name]));
  const list = facilityId
    ? facilityStore.enclosures.filter((e) => e.facilityId === facilityId)
    : facilityStore.enclosures;

  return list.map((enc) => {
    const assignedAnimals = facilityStore.facilityAnimals.filter(
      (a) => !a.archived && a.enclosureId === enc.id,
    );
    const assignedCount = assignedAnimals.length;
    const availableSlots = Math.max(0, enc.capacity - assignedCount);
    const occupancyPercent =
      enc.capacity > 0 ? Math.min(100, Math.round((assignedCount / enc.capacity) * 100)) : 0;

    return {
      ...enc,
      facilityName: facilityMap.get(enc.facilityId) ?? "Unassigned Facility",
      assignedCount,
      availableSlots,
      occupancyPercent,
      assignedAnimalIds: assignedAnimals.map((a) => a.id),
    };
  });
}

export function createFacilityInStore(payload: {
  name: string;
  shortDescription: string;
  address?: string;
  image?: string;
  status?: FacilityStatus;
}): FacilityRecord {
  const num = facilityStore.facilities.length + 1;
  const id = `FAC-${String(num).padStart(2, "0")}`;
  const created: FacilityRecord = {
    id,
    name: payload.name.trim(),
    shortDescription: payload.shortDescription.trim(),
    address: payload.address?.trim() || undefined,
    image:
      payload.image?.trim() || "/images/facilities/facility_main_residence_1797225873393.jpg",
    status: payload.status ?? "Active",
    createdAt: getLocalISO(0),
  };
  facilityStore.facilities.push(created);
  return created;
}

export function updateFacilityInStore(
  facilityId: string,
  updates: Partial<Pick<FacilityRecord, "name" | "shortDescription" | "address" | "image" | "status">>,
): FacilityRecord | null {
  const fac = facilityStore.facilities.find((f) => f.id === facilityId);
  if (!fac) return null;
  if (updates.name !== undefined) fac.name = updates.name.trim();
  if (updates.shortDescription !== undefined) fac.shortDescription = updates.shortDescription.trim();
  if (updates.address !== undefined) fac.address = updates.address.trim() || undefined;
  if (updates.image !== undefined && updates.image.trim()) fac.image = updates.image.trim();
  if (updates.status !== undefined) fac.status = updates.status;
  return fac;
}

export function generateNextEnclosureId(): string {
  const maxNum = facilityStore.enclosures.reduce((max, enc) => {
    const match = enc.id.match(/(\d+)$/);
    const n = match ? Number(match[1]) : 0;
    return Math.max(max, Number.isFinite(n) ? n : 0);
  }, 0);
  return `ENC-${String(maxNum + 1).padStart(3, "0")}`;
}

export function createEnclosureInStore(payload: {
  id?: string;
  facilityId: string;
  name: string;
  enclosureType: EnclosureType;
  compatibleSpecies: string[];
  capacity: number;
  environmentalRequirements: string;
  image?: string;
}): { ok: true; enclosure: EnrichedEnclosure } | { ok: false; error: string } {
  const facility = facilityStore.facilities.find((f) => f.id === payload.facilityId);
  if (!facility) {
    return { ok: false, error: "Selected facility does not exist." };
  }
  if (!payload.name.trim()) {
    return { ok: false, error: "Enclosure name is required." };
  }
  if (!Number.isFinite(payload.capacity) || payload.capacity < 1) {
    return { ok: false, error: "Capacity limit must be at least 1." };
  }

  const candidateId = payload.id?.trim().toUpperCase() || generateNextEnclosureId();
  if (facilityStore.enclosures.some((e) => e.id.toUpperCase() === candidateId)) {
    return { ok: false, error: `Enclosure ID "${candidateId}" already exists.` };
  }

  const today = getLocalISO(0);
  const nextWeek = getLocalISO(7);
  const created: EnclosureRecord = {
    id: candidateId,
    facilityId: payload.facilityId,
    name: payload.name.trim(),
    enclosureType: payload.enclosureType,
    compatibleSpecies: payload.compatibleSpecies.filter((s) => s.trim().length > 0),
    capacity: Math.floor(payload.capacity),
    environmentalRequirements: payload.environmentalRequirements.trim() || "24–30°C | 55–70% RH",
    operationalStatus: "Active",
    condition: "Good",
    lastInspectionDate: today,
    nextInspectionDate: nextWeek,
    image: payload.image?.trim() || "/images/facilities/enclosure_iguana_habitat_1797225873453.jpg",
  };
  facilityStore.enclosures.push(created);

  facilityStore.inspections.unshift({
    id: `INS-${100 + facilityStore.inspections.length + 1}`,
    enclosureId: created.id,
    inspectionDate: today,
    condition: "Good",
    findings: "Initial habitat setup and environmental calibration passed.",
    actionTaken: "Enclosure commissioned for occupancy.",
    inspectedBy: "Facility Admin",
    nextInspectionDate: nextWeek,
  });

  const enriched = getEnrichedEnclosures(payload.facilityId).find((e) => e.id === created.id)!;
  return { ok: true, enclosure: enriched };
}

export function updateEnclosureInStore(
  enclosureId: string,
  updates: {
    name?: string;
    enclosureType?: EnclosureType;
    compatibleSpecies?: string[];
    capacity?: number;
    environmentalRequirements?: string;
    operationalStatus?: EnclosureOperationalStatus;
    condition?: EnclosureCondition;
    image?: string;
  },
): { ok: true; enclosure: EnrichedEnclosure } | { ok: false; error: string } {
  const enc = facilityStore.enclosures.find((e) => e.id === enclosureId);
  if (!enc) return { ok: false, error: "Enclosure not found." };

  const currentOccupancy = facilityStore.facilityAnimals.filter(
    (a) => !a.archived && a.enclosureId === enclosureId,
  ).length;

  if (updates.capacity !== undefined) {
    if (!Number.isFinite(updates.capacity) || updates.capacity < 1) {
      return { ok: false, error: "Capacity limit must be at least 1." };
    }
    if (updates.capacity < currentOccupancy) {
      return {
        ok: false,
        error: `Capacity cannot be reduced below current occupancy (${currentOccupancy} assigned).`,
      };
    }
    enc.capacity = Math.floor(updates.capacity);
  }

  if (updates.name !== undefined && updates.name.trim()) enc.name = updates.name.trim();
  if (updates.enclosureType !== undefined) enc.enclosureType = updates.enclosureType;
  if (updates.compatibleSpecies !== undefined) {
    enc.compatibleSpecies = updates.compatibleSpecies.filter((s) => s.trim().length > 0);
  }
  if (updates.environmentalRequirements !== undefined) {
    enc.environmentalRequirements = updates.environmentalRequirements.trim();
  }
  if (updates.operationalStatus !== undefined) enc.operationalStatus = updates.operationalStatus;
  if (updates.condition !== undefined) enc.condition = updates.condition;
  if (updates.image !== undefined && updates.image.trim()) enc.image = updates.image.trim();

  const enriched = getEnrichedEnclosures().find((e) => e.id === enclosureId)!;
  return { ok: true, enclosure: enriched };
}

export function updateEnclosureConditionInStore(
  enclosureId: string,
  payload: {
    condition: EnclosureCondition;
    operationalStatus?: EnclosureOperationalStatus;
    notes?: string;
    inspectedBy?: string;
  },
): { ok: true; enclosure: EnrichedEnclosure } | { ok: false; error: string } {
  const enc = facilityStore.enclosures.find((e) => e.id === enclosureId);
  if (!enc) return { ok: false, error: "Enclosure not found." };

  const today = getLocalISO(0);
  const nextWeek = getLocalISO(7);
  enc.condition = payload.condition;
  if (payload.operationalStatus) {
    enc.operationalStatus = payload.operationalStatus;
  } else if (payload.condition === "Requires Repair") {
    enc.operationalStatus = "Maintenance";
  } else if (payload.condition === "Good") {
    enc.operationalStatus = "Active";
  }
  enc.lastInspectionDate = today;
  enc.nextInspectionDate = nextWeek;

  facilityStore.inspections.unshift({
    id: `INS-${100 + facilityStore.inspections.length + 1}`,
    enclosureId,
    inspectionDate: today,
    condition: payload.condition,
    findings: payload.notes?.trim() || `Status updated to ${payload.condition}.`,
    actionTaken:
      payload.condition === "Good"
        ? "Cleared for active occupancy."
        : "Maintenance review scheduled.",
    inspectedBy: payload.inspectedBy?.trim() || "Facility Admin",
    nextInspectionDate: nextWeek,
  });

  const enriched = getEnrichedEnclosures().find((e) => e.id === enclosureId)!;
  return { ok: true, enclosure: enriched };
}

export function assignAnimalsToEnclosureInStore(
  enclosureId: string,
  animalIds: string[],
): { ok: true; enclosure: EnrichedEnclosure; assignedIds: string[] } | { ok: false; error: string } {
  const enc = facilityStore.enclosures.find((e) => e.id === enclosureId);
  if (!enc) return { ok: false, error: "Enclosure not found." };

  const uniqueIds = Array.from(new Set(animalIds.map((id) => id.trim()).filter(Boolean)));
  if (uniqueIds.length === 0) {
    return { ok: false, error: "Select at least one animal to assign." };
  }

  const currentOccupancy = facilityStore.facilityAnimals.filter(
    (a) => !a.archived && a.enclosureId === enclosureId,
  ).length;
  const availableSlots = Math.max(0, enc.capacity - currentOccupancy);

  if (uniqueIds.length > availableSlots) {
    return {
      ok: false,
      error:
        availableSlots === 0
          ? "Enclosure is at maximum capacity."
          : `Selected animals (${uniqueIds.length}) exceed available capacity (${availableSlots} slots left).`,
    };
  }

  for (const id of uniqueIds) {
    const animal = facilityStore.facilityAnimals.find((a) => a.id === id);
    if (!animal || animal.archived) {
      return { ok: false, error: `Animal "${id}" is unavailable or archived.` };
    }
    if (animal.enclosureId === enclosureId) {
      return { ok: false, error: `${animal.id} (${animal.name}) is already assigned to ${enc.id}.` };
    }
    if (animal.enclosureId !== null) {
      return {
        ok: false,
        error: `${animal.id} (${animal.name}) is already assigned to ${animal.enclosureId}. Use Internal Movement instead.`,
      };
    }
    if (!isAnimalCompatibleWithEnclosure(animal, enc)) {
      return {
        ok: false,
        error: `${animal.species} (${animal.id}) is not compatible with ${enc.name}.`,
      };
    }
  }

  const facilityMap = new Map(facilityStore.facilities.map((f) => [f.id, f.name]));
  const toFacilityName = facilityMap.get(enc.facilityId) ?? "Unassigned";
  const now = new Date();
  const timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

  for (const id of uniqueIds) {
    const animal = facilityStore.facilityAnimals.find((a) => a.id === id)!;
    animal.enclosureId = enclosureId;

    const vetAnimal = vetStore.animals.find((a) => a.id === id);
    if (vetAnimal) {
      vetAnimal.enclosureId = enclosureId;
    }

    facilityStore.movementHistory.unshift({
      id: `MOV-${101 + facilityStore.movementHistory.length}`,
      animalId: animal.id,
      animalName: animal.name,
      species: animal.species,
      fromFacilityId: null,
      fromFacilityName: "Unassigned",
      fromEnclosureId: null,
      fromEnclosureName: "Unassigned",
      toFacilityId: enc.facilityId,
      toFacilityName,
      toEnclosureId: enc.id,
      toEnclosureName: enc.name,
      movedAt: `${getLocalISO(0)} ${timeStr}`,
      movedBy: "Facility Admin",
      reason: "Enclosure assignment",
    });
  }

  const enriched = getEnrichedEnclosures().find((e) => e.id === enclosureId)!;
  return { ok: true, enclosure: enriched, assignedIds: uniqueIds };
}

export function unassignAnimalFromEnclosureInStore(
  enclosureId: string,
  animalId: string,
): { ok: true; enclosure: EnrichedEnclosure } | { ok: false; error: string } {
  const enc = facilityStore.enclosures.find((e) => e.id === enclosureId);
  if (!enc) return { ok: false, error: "Enclosure not found." };

  const animal = facilityStore.facilityAnimals.find((a) => a.id === animalId);
  if (!animal || animal.archived) {
    return { ok: false, error: `Animal "${animalId}" was not found.` };
  }
  if (animal.enclosureId !== enclosureId) {
    return { ok: false, error: `${animal.id} is not assigned to ${enclosureId}.` };
  }

  const facilityMap = new Map(facilityStore.facilities.map((f) => [f.id, f.name]));
  const fromFacilityName = facilityMap.get(enc.facilityId) ?? "Unassigned";
  const now = new Date();
  const timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

  animal.enclosureId = null;
  const vetAnimal = vetStore.animals.find((a) => a.id === animalId);
  if (vetAnimal) {
    vetAnimal.enclosureId = "";
  }

  facilityStore.movementHistory.unshift({
    id: `MOV-${101 + facilityStore.movementHistory.length}`,
    animalId: animal.id,
    animalName: animal.name,
    species: animal.species,
    fromFacilityId: enc.facilityId,
    fromFacilityName,
    fromEnclosureId: enc.id,
    fromEnclosureName: enc.name,
    toFacilityId: enc.facilityId,
    toFacilityName: "Unassigned",
    toEnclosureId: "Unassigned",
    toEnclosureName: "Unassigned",
    movedAt: `${getLocalISO(0)} ${timeStr}`,
    movedBy: "Facility Admin",
    reason: "Enclosure unassignment",
  });

  const enriched = getEnrichedEnclosures().find((e) => e.id === enclosureId)!;
  return { ok: true, enclosure: enriched };
}

export function moveAnimalBetweenEnclosuresInStore(payload: {
  animalId: string;
  destinationEnclosureId: string;
  reason?: string;
  movedBy?: string;
}): { ok: true; movement: AnimalMovementRecord } | { ok: false; error: string } {
  const animal = facilityStore.facilityAnimals.find((a) => a.id === payload.animalId);
  if (!animal || animal.archived) {
    return { ok: false, error: "Animal record not found or archived." };
  }
  if (!animal.enclosureId) {
    return {
      ok: false,
      error: "Animal is not currently assigned to an enclosure. Use Assign Animals instead.",
    };
  }
  if (animal.enclosureId === payload.destinationEnclosureId) {
    return { ok: false, error: "Destination enclosure must differ from current enclosure." };
  }

  const fromEnclosure = facilityStore.enclosures.find((e) => e.id === animal.enclosureId);
  const toEnclosure = facilityStore.enclosures.find(
    (e) => e.id === payload.destinationEnclosureId,
  );
  if (!toEnclosure) {
    return { ok: false, error: "Destination enclosure not found." };
  }
  if (toEnclosure.operationalStatus !== "Active") {
    return {
      ok: false,
      error: `${toEnclosure.id} (${toEnclosure.name}) is ${toEnclosure.operationalStatus} and unavailable for animal transfers.`,
    };
  }
  if (!isAnimalCompatibleWithEnclosure(animal, toEnclosure)) {
    return {
      ok: false,
      error: `${animal.species} is not compatible with ${toEnclosure.name} (${toEnclosure.compatibleSpecies.join(", ")}).`,
    };
  }

  const destOccupied = facilityStore.facilityAnimals.filter(
    (a) => !a.archived && a.enclosureId === toEnclosure.id,
  ).length;
  if (destOccupied >= toEnclosure.capacity) {
    return {
      ok: false,
      error: `${toEnclosure.id} (${toEnclosure.name}) is at full capacity (${destOccupied}/${toEnclosure.capacity}).`,
    };
  }

  const facilityMap = new Map(facilityStore.facilities.map((f) => [f.id, f.name]));
  const fromFacilityId = fromEnclosure?.facilityId ?? null;
  const fromFacilityName = fromFacilityId ? facilityMap.get(fromFacilityId) ?? "Unassigned" : "Unassigned";
  const toFacilityName = facilityMap.get(toEnclosure.facilityId) ?? "Unassigned";

  const now = new Date();
  const timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  const movement: AnimalMovementRecord = {
    id: `MOV-${101 + facilityStore.movementHistory.length}`,
    animalId: animal.id,
    animalName: animal.name,
    species: animal.species,
    fromFacilityId,
    fromFacilityName,
    fromEnclosureId: fromEnclosure?.id ?? null,
    fromEnclosureName: fromEnclosure?.name ?? "Previous Bay",
    toFacilityId: toEnclosure.facilityId,
    toFacilityName,
    toEnclosureId: toEnclosure.id,
    toEnclosureName: toEnclosure.name,
    movedAt: `${getLocalISO(0)} ${timeStr}`,
    movedBy: payload.movedBy?.trim() || "Facility Admin",
    reason: payload.reason?.trim() || "",
  };

  animal.enclosureId = toEnclosure.id;
  const vetAnimal = vetStore.animals.find((a) => a.id === animal.id);
  if (vetAnimal) {
    vetAnimal.enclosureId = toEnclosure.id;
  }

  facilityStore.movementHistory.unshift(movement);
  return { ok: true, movement };
}

export function moveAnimalsBetweenEnclosuresInStore(payload: {
  animalIds: string[];
  destinationEnclosureId: string;
  reason?: string;
  movedBy?: string;
}): { ok: true; movements: AnimalMovementRecord[] } | { ok: false; error: string } {
  const uniqueIds = Array.from(new Set(payload.animalIds.map((id) => id.trim()).filter(Boolean)));
  if (uniqueIds.length === 0) {
    return { ok: false, error: "Select at least one animal to transfer." };
  }

  const toEnclosure = facilityStore.enclosures.find(
    (e) => e.id === payload.destinationEnclosureId,
  );
  if (!toEnclosure) {
    return { ok: false, error: "Destination enclosure not found." };
  }
  if (toEnclosure.operationalStatus !== "Active") {
    return {
      ok: false,
      error: `${toEnclosure.id} (${toEnclosure.name}) is ${toEnclosure.operationalStatus} and unavailable for animal transfers.`,
    };
  }

  const resolvedAnimals: FacilityAnimalRecord[] = [];
  for (const id of uniqueIds) {
    const animal = facilityStore.facilityAnimals.find((a) => a.id === id);
    if (!animal || animal.archived) {
      return { ok: false, error: `Animal "${id}" was not found or is archived.` };
    }
    if (!animal.enclosureId) {
      return {
        ok: false,
        error: `${animal.id} is not currently assigned to an enclosure. Use Assign Animals instead.`,
      };
    }
    if (animal.enclosureId === toEnclosure.id) {
      return { ok: false, error: `${animal.id} is already in ${toEnclosure.id}.` };
    }
    if (!isAnimalCompatibleWithEnclosure(animal, toEnclosure)) {
      return {
        ok: false,
        error: `${animal.species} (${animal.id}) is not compatible with ${toEnclosure.name} (${toEnclosure.compatibleSpecies.join(", ")}).`,
      };
    }
    resolvedAnimals.push(animal);
  }

  const destOccupied = facilityStore.facilityAnimals.filter(
    (a) => !a.archived && a.enclosureId === toEnclosure.id,
  ).length;
  const availableSlots = Math.max(0, toEnclosure.capacity - destOccupied);
  if (resolvedAnimals.length > availableSlots) {
    return {
      ok: false,
      error:
        availableSlots === 0
          ? `${toEnclosure.id} (${toEnclosure.name}) is at full capacity (${destOccupied}/${toEnclosure.capacity}).`
          : `Selected ${resolvedAnimals.length} animals exceed remaining capacity in ${toEnclosure.id} (${availableSlots} slots available).`,
    };
  }

  const facilityMap = new Map(facilityStore.facilities.map((f) => [f.id, f.name]));
  const toFacilityName = facilityMap.get(toEnclosure.facilityId) ?? "Unassigned";
  const now = new Date();
  const timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  const movedAt = `${getLocalISO(0)} ${timeStr}`;
  const movedBy = payload.movedBy?.trim() || "Facility Admin";
  const reason = payload.reason?.trim() || "";

  const movements: AnimalMovementRecord[] = [];
  for (const animal of resolvedAnimals) {
    const fromEnclosure = facilityStore.enclosures.find((e) => e.id === animal.enclosureId);
    const fromFacilityId = fromEnclosure?.facilityId ?? null;
    const fromFacilityName = fromFacilityId
      ? facilityMap.get(fromFacilityId) ?? "Unassigned"
      : "Unassigned";

    const movement: AnimalMovementRecord = {
      id: `MOV-${101 + facilityStore.movementHistory.length}`,
      animalId: animal.id,
      animalName: animal.name,
      species: animal.species,
      fromFacilityId,
      fromFacilityName,
      fromEnclosureId: fromEnclosure?.id ?? null,
      fromEnclosureName: fromEnclosure?.name ?? "Previous Bay",
      toFacilityId: toEnclosure.facilityId,
      toFacilityName,
      toEnclosureId: toEnclosure.id,
      toEnclosureName: toEnclosure.name,
      movedAt,
      movedBy,
      reason,
    };

    animal.enclosureId = toEnclosure.id;
    const vetAnimal = vetStore.animals.find((a) => a.id === animal.id);
    if (vetAnimal) {
      vetAnimal.enclosureId = toEnclosure.id;
    }

    facilityStore.movementHistory.unshift(movement);
    movements.push(movement);
  }

  return { ok: true, movements };
}

