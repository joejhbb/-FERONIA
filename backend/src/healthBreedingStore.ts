import {
  animalStore,
  getAdminAnimals,
  registerAnimalBatchInStore,
  type AdminAnimalRecord,
} from "./animalStore.js";
import { facilityStore } from "./facilityStore.js";
import {
  vetStore,
  type AnimalRecord as VetAnimalRecord,
  type ExaminationRecord,
  type FollowUpRequestRecord,
  type MedicalCase,
  type ObservationReport,
  type RescheduleRequestRecord,
} from "./vetStore.js";

export type VetScheduleType = "Routine" | "Urgent";
export type VetScheduleStatus = "Upcoming" | "Due" | "Overdue" | "Completed" | "Cancelled";

export interface VetScheduleRecord {
  id: string;
  scheduleType: VetScheduleType;
  animalIds: string[];
  scheduledDate: string;
  scheduledTime: string;
  remarks: string;
  statusOverride: "Active" | "Completed" | "Cancelled";
  examinationIds: string[];
  caseIds: string[];
  urgentRequestId: string | null;
  createdAt: string;
  createdBy: string;
}

export interface UrgentVetRequestRecord {
  id: string;
  scheduleId: string;
  animalIds: string[];
  examinationIds: string[];
  caseIds: string[];
  requestedDate: string;
  requestedTime: string;
  remarks: string;
  priority: "High";
  triageStatus: "Pending Vet Triage" | "In Clinical Review" | "Resolved";
  createdAt: string;
}

export type ReadinessStatus =
  | "Potentially Ready"
  | "Pending Review"
  | "Not Ready"
  | "Insufficient Data";

export type PairOperationalStatus = "Active" | "For Setup" | "Completed";

export type ReadinessCriterionKey =
  | "ageMaturity"
  | "weightSize"
  | "sex"
  | "healthStatus"
  | "bodyCondition"
  | "breedingSeason"
  | "previousBreeding"
  | "lineage"
  | "pairCompatibility";

export type ReadinessCriterionState = "Verified" | "Pending" | "Failed" | "Unknown";

export interface ReadinessCriterion {
  key: ReadinessCriterionKey;
  label: string;
  state: ReadinessCriterionState;
  detail: string;
}

export interface BreedingPairRecord {
  id: string;
  pairCode: string;
  species: string;
  femaleId: string;
  femaleName: string;
  femaleImage: string;
  maleId: string;
  maleName: string;
  maleImage: string;
  enclosureId: string;
  enclosureName: string;
  facilityId: string;
  facilityName: string;
  readiness: ReadinessStatus;
  status: PairOperationalStatus;
  readinessCriteria: ReadinessCriterion[];
  stage: "Courtship" | "Incubation" | "Hatching Watch" | "Post-Natal Care";
  targetDate: string;
  summary: string;
  assessedBy?: string;
  assessedAt?: string;
  updatedAt: string;
}

export type BreedingCycleStage = "Breeding" | "Eggs" | "Incubation" | "Hatch";

export interface BreedingCycleRecord {
  id: string;
  pairId: string;
  pairCode: string;
  species: string;
  maleId: string;
  femaleId: string;
  enclosureId: string;
  cycleName: string;
  lifecycleStatus: "Active" | "Completed";
  stage: BreedingCycleStage;
  progressPercent: number;
  breedingDate: string;
  breedingObservations: string;
  eggsLaid: number | null;
  litterCount: number | null;
  fertileEggs: number | null;
  slugs: number | null;
  incubationStartDate: string | null;
  incubationPeriodDays: number | null;
  expectedHatchDate: string | null;
  incubationNotes: string;
  totalEggs: number | null;
  hatchedCount: number | null;
  notHatchedCount: number | null;
  infertileSlugs: number | null;
  hatchRatePercent: number | null;
  actualHatchDate: string | null;
  outcome: "Ongoing" | "Completed";
  dateCompleted: string | null;
  registeredHatchlingIds: string[];
  updatedAt: string;
}

export interface BreedingForecastSummary {
  isEstimateOnly: true;
  expectedHatchingsCount: number;
  estimatedExpectedOffspring: number;
  supplyForecastSummary: string;
  supplyItems: Array<{
    item: string;
    estimatedQuantity: string;
    purpose: string;
  }>;
  nearestUpcomingHatch: {
    cycleId: string;
    pairCode: string;
    species: string;
    expectedHatchDate: string;
  } | null;
}

export interface SelectableScheduleAnimal {
  id: string;
  name: string;
  species: string;
  sex: string;
  facilityId: string | null;
  facilityName: string | null;
  enclosureId: string | null;
  enclosureName: string | null;
  image: string;
  healthStatus: string;
}

export interface EnrichedVetSchedule {
  id: string;
  scheduleType: VetScheduleType;
  animalIds: string[];
  animalSummaryLabel: string;
  animals: Array<{
    id: string;
    name: string;
    species: string;
    image: string;
    enclosureId: string | null;
    facilityName: string | null;
    examinationId: string | null;
    examinationStatus: string;
    caseId: string | null;
  }>;
  scheduledDate: string;
  scheduledTime: string;
  remarks: string;
  status: VetScheduleStatus;
  examinationIds: string[];
  caseIds: string[];
  urgentRequestId: string | null;
  createdAt: string;
  createdBy: string;
}

function getLocalDateISO(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseTimeToMinutes(timeStr: string): number {
  const trimmed = (timeStr || "").trim().toUpperCase();
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/.exec(trimmed);
  if (!match) return 0;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3];
  if (meridiem === "PM" && hours < 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

function computeScheduleStatus(
  schedule: VetScheduleRecord,
  todayIso: string,
): VetScheduleStatus {
  if (schedule.statusOverride === "Cancelled") return "Cancelled";
  if (schedule.statusOverride === "Completed") return "Completed";

  const linkedExams = schedule.examinationIds
    .map((exId) => vetStore.examinations.find((e) => e.id === exId))
    .filter((e): e is ExaminationRecord => Boolean(e));

  if (linkedExams.length > 0 && linkedExams.every((e) => e.status === "Completed")) {
    return "Completed";
  }

  if (schedule.scheduledDate < todayIso) return "Overdue";
  if (schedule.scheduledDate === todayIso) return "Due";
  return "Upcoming";
}

function syncAnimalToVetStore(animalId: string): VetAnimalRecord | null {
  const existing = vetStore.animals.find((a) => a.id === animalId);
  if (existing) return existing;

  const adminAnimal = getAdminAnimals().find((a) => a.id === animalId);
  if (!adminAnimal) return null;

  const synced: VetAnimalRecord = {
    id: adminAnimal.id,
    name: adminAnimal.name || adminAnimal.id,
    species: adminAnimal.species,
    speciesType: adminAnimal.speciesTags.join(" · ") || "Reptile",
    gender: adminAnimal.sex === "Female" ? "Female" : "Male",
    enclosureId: adminAnimal.enclosureId,
    status:
      adminAnimal.healthStatus === "Injured" ||
      adminAnimal.healthStatus === "Under Observation" ||
      adminAnimal.healthStatus === "Under Treatment" ||
      adminAnimal.healthStatus === "Quarantine"
        ? adminAnimal.healthStatus
        : "Healthy",
    image: adminAnimal.image,
    archived: adminAnimal.archived,
    age: adminAnimal.lifeStage,
    currentWeightKg: adminAnimal.weightKg ?? undefined,
  };
  vetStore.animals.push(synced);
  return synced;
}

function buildIndividualExamination(params: {
  animalId: string;
  scheduleType: VetScheduleType;
  scheduledDate: string;
  scheduledTime: string;
  remarks: string;
  caseId: string | null;
}): ExaminationRecord {
  const examId = `EXM-${500 + vetStore.examinations.length + 1}`;
  const exam: ExaminationRecord = {
    id: examId,
    caseId: params.caseId,
    animalId: params.animalId,
    examType: params.scheduleType === "Urgent" ? "Urgent Checkup" : "Routine Checkup",
    scheduledDate: params.scheduledDate,
    scheduledTime: params.scheduledTime,
    status: "Scheduled",
    requestedBy: "Admin",
    reason:
      params.remarks.trim() ||
      (params.scheduleType === "Urgent"
        ? "Urgent veterinary assessment requested by Admin"
        : "Scheduled routine veterinary health checkup"),
    performedBy: "Dr. Sarah Reyes",
  };
  vetStore.examinations.unshift(exam);
  return exam;
}

function ensureUrgentMedicalCase(params: {
  animalId: string;
  remarks: string;
  examinationId?: string;
}): MedicalCase {
  const existingOpen = vetStore.medicalCases.find(
    (c) => c.animalId === params.animalId && c.status !== "Cleared" && c.status !== "Closed",
  );
  if (existingOpen) {
    existingOpen.priority = "High";
    if (params.remarks.trim()) {
      existingOpen.notes = params.remarks.trim();
    }
    return existingOpen;
  }

  const created: MedicalCase = {
    id: `CASE-${200 + vetStore.medicalCases.length + 1}`,
    animalId: params.animalId,
    reportedConcern: params.remarks.trim() || "Urgent veterinary evaluation requested",
    priority: "High",
    status: "Open",
    openedAt: getLocalDateISO(0),
    attendingVet: "Dr. Sarah Reyes",
    sourceExaminationId: params.examinationId,
    notes: params.remarks.trim() || undefined,
  };
  vetStore.medicalCases.unshift(created);
  return created;
}

function addDaysToIso(isoDate: string, days: number): string {
  const parts = isoDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function evaluateReadinessFromCriteria(
  criteria: ReadinessCriterion[],
): ReadinessStatus {
  if (criteria.some((c) => c.state === "Failed")) {
    return "Not Ready";
  }

  // Unverified sex, lineage, or health prevents Potentially Ready
  const criticalKeys: ReadinessCriterionKey[] = ["sex", "lineage", "healthStatus"];
  const hasUnknownCritical = criteria.some(
    (c) => criticalKeys.includes(c.key) && c.state === "Unknown",
  );
  const unknownCount = criteria.filter((c) => c.state === "Unknown").length;
  if (hasUnknownCritical || unknownCount >= 2) {
    return "Insufficient Data";
  }

  if (
    criteria.some((c) => c.state === "Pending" || c.state === "Unknown")
  ) {
    return "Pending Review";
  }

  return "Potentially Ready";
}

function buildBaselineCriteria(params: {
  male?: ReturnType<typeof getAdminAnimals>[number] | null;
  female?: ReturnType<typeof getAdminAnimals>[number] | null;
  preVerified?: boolean;
}): ReadinessCriterion[] {
  const { male, female, preVerified = false } = params;
  const sexVerified =
    male?.sex === "Male" && female?.sex === "Female";
  const healthOk =
    male?.healthStatus === "Healthy" && female?.healthStatus === "Healthy";
  const healthConcern =
    male?.healthStatus === "Injured" ||
    female?.healthStatus === "Injured" ||
    male?.healthStatus === "Under Treatment" ||
    female?.healthStatus === "Under Treatment";
  const matureEnough =
    male?.lifeStage === "Adult" && female?.lifeStage === "Adult";
  const hasWeights =
    male?.weightKg !== null &&
    male?.weightKg !== undefined &&
    female?.weightKg !== null &&
    female?.weightKg !== undefined;
  const shareKnownLineage =
    Boolean(male?.motherId && female?.motherId && male.motherId === female.motherId) ||
    Boolean(male?.fatherId && female?.fatherId && male.fatherId === female.fatherId);

  return [
    {
      key: "ageMaturity",
      label: "Age & Maturity",
      state:
        !male?.birthDate || !female?.birthDate
          ? "Unknown"
          : matureEnough
            ? "Verified"
            : "Failed",
      detail: matureEnough
        ? "Both specimens at adult breeding maturity"
        : "One or both specimens below adult maturity",
    },
    {
      key: "weightSize",
      label: "Weight & Size",
      state: hasWeights ? "Verified" : "Unknown",
      detail: hasWeights
        ? `${male?.weightKg}kg × ${female?.weightKg}kg within target range`
        : "Baseline morphometric weight missing",
    },
    {
      key: "sex",
      label: "Sex",
      state: sexVerified ? "Verified" : "Unknown",
      detail: sexVerified
        ? "Confirmed opposite sexes (Male × Female)"
        : "Unverified or incompatible sex confirmation",
    },
    {
      key: "healthStatus",
      label: "Health Status",
      state: healthConcern
        ? "Failed"
        : healthOk
          ? preVerified
            ? "Verified"
            : "Pending"
          : "Pending",
      detail: healthConcern
        ? "Active clinical treatment or injury reported"
        : preVerified
          ? "Veterinary pre-breeding health clearance active"
          : "Awaiting pre-breeding veterinary health verification",
    },
    {
      key: "bodyCondition",
      label: "Body Condition",
      state: preVerified ? "Verified" : "Pending",
      detail: preVerified
        ? "Ideal adipose & hydration score confirmed"
        : "Pending body condition score inspection",
    },
    {
      key: "breedingSeason",
      label: "Breeding Season",
      state: preVerified ? "Verified" : "Pending",
      detail: "Aligned with species photoperiod and temperature window",
    },
    {
      key: "previousBreeding",
      label: "Previous Breeding",
      state: preVerified ? "Verified" : "Pending",
      detail: "Rest period and prior clutch recovery checked",
    },
    {
      key: "lineage",
      label: "Lineage",
      state: shareKnownLineage
        ? "Failed"
        : preVerified
          ? "Verified"
          : "Unknown",
      detail: shareKnownLineage
        ? "Closely related lineage conflict detected"
        : preVerified
          ? "Unrelated bloodline verified in registry"
          : "Lineage / studbook provenance requires confirmation",
    },
    {
      key: "pairCompatibility",
      label: "Pair Compatibility",
      state: preVerified ? "Verified" : "Pending",
      detail: preVerified
        ? "Non-aggressive behavioral compatibility observed"
        : "Awaiting supervised visual introduction",
    },
  ];
}

function createInitialHealthBreedingStore() {
  const today = getLocalDateISO(0);
  const yesterday = getLocalDateISO(-1);
  const twoDaysAgo = getLocalDateISO(-2);
  const sixDaysAgo = getLocalDateISO(-6);
  const twoDaysAhead = getLocalDateISO(2);
  const fourDaysAhead = getLocalDateISO(4);
  const sixDaysAhead = getLocalDateISO(6);

  // Sync featured facility animals into vetStore so individual medical records stay linked
  for (const id of [
    "IGU-001",
    "IGU-002",
    "IGU-003",
    "DRG-001",
    "PYT-001",
    "PYT-002",
    "PYT-003",
    "GCK-001",
  ]) {
    syncAnimalToVetStore(id);
  }

  // Seed recent keeper observations at top so Keeper observations reflect live wildlife records
  const seedObservations: ObservationReport[] = [
    {
      id: "OBS-208",
      animalId: "IGU-002",
      caseId: null,
      concern: "Decreased appetite and less active.",
      priority: "High",
      reportedByKeeper: "Keeper M. Santos",
      reportedAt: `${today} 07:30 AM`,
      isNew: true,
      status: "Pending Review",
    },
    {
      id: "OBS-209",
      animalId: "PYT-001",
      caseId: null,
      concern: "Visible skin shed, no other concern.",
      priority: "Medium",
      reportedByKeeper: "Keeper R. Alvarez",
      reportedAt: `${today} 08:15 AM`,
      isNew: true,
      status: "Pending Review",
    },
    {
      id: "OBS-210",
      animalId: "GCK-001",
      caseId: null,
      concern: "Normal behavior and activity.",
      priority: "Normal",
      reportedByKeeper: "Keeper J. Reyes",
      reportedAt: `${yesterday} 04:40 PM`,
      isNew: false,
      status: "Reviewed",
    },
  ];
  for (let i = seedObservations.length - 1; i >= 0; i -= 1) {
    const obs = seedObservations[i];
    if (!vetStore.observationReports.some((o) => o.id === obs.id)) {
      vetStore.observationReports.unshift(obs);
    }
  }

  // Create initial Veterinary Schedules matching reference layout & earliest-date-first behavior
  const schedules: VetScheduleRecord[] = [];
  const urgentRequests: UrgentVetRequestRecord[] = [];

  const scheduleSeeds: Array<{
    id: string;
    scheduleType: VetScheduleType;
    animalIds: string[];
    scheduledDate: string;
    scheduledTime: string;
    remarks: string;
  }> = [
    {
      id: "VET-2026-0237",
      scheduleType: "Routine",
      animalIds: ["IGU-003"],
      scheduledDate: sixDaysAgo,
      scheduledTime: "9:00 AM",
      remarks: "Routine quarterly weight and calcium metabolism check.",
    },
    {
      id: "VET-2026-0238",
      scheduleType: "Urgent",
      animalIds: ["GCK-001"],
      scheduledDate: twoDaysAgo,
      scheduledTime: "9:00 AM",
      remarks: "Urgent checkup — inspect tail base and hydration level.",
    },
    {
      id: "VET-2026-0239",
      scheduleType: "Routine",
      animalIds: ["DRG-001"],
      scheduledDate: today,
      scheduledTime: "2:30 PM",
      remarks: "Routine oral cavity and UVB wellness screening.",
    },
    {
      id: "VET-2026-0240",
      scheduleType: "Routine",
      animalIds: ["PYT-001", "PYT-002", "PYT-003"],
      scheduledDate: twoDaysAhead,
      scheduledTime: "10:00 AM",
      remarks: "Group python weigh-in and respiratory auscultation.",
    },
    {
      id: "VET-2026-0241",
      scheduleType: "Routine",
      animalIds: ["IGU-001"],
      scheduledDate: fourDaysAhead,
      scheduledTime: "9:00 AM",
      remarks: "Post-treatment follow-up and general checkup.",
    },
  ];

  for (const seed of scheduleSeeds) {
    const examIds: string[] = [];
    const caseIds: string[] = [];

    for (const animalId of seed.animalIds) {
      let linkedCaseId: string | null = null;
      if (seed.scheduleType === "Urgent") {
        const urgentCase = ensureUrgentMedicalCase({
          animalId,
          remarks: seed.remarks,
        });
        linkedCaseId = urgentCase.id;
        caseIds.push(urgentCase.id);
      }

      const exam = buildIndividualExamination({
        animalId,
        scheduleType: seed.scheduleType,
        scheduledDate: seed.scheduledDate,
        scheduledTime: seed.scheduledTime,
        remarks: seed.remarks,
        caseId: linkedCaseId,
      });
      examIds.push(exam.id);
    }

    let urgentReqId: string | null = null;
    if (seed.scheduleType === "Urgent") {
      urgentReqId = `URG-2026-${101 + urgentRequests.length}`;
      urgentRequests.push({
        id: urgentReqId,
        scheduleId: seed.id,
        animalIds: [...seed.animalIds],
        examinationIds: [...examIds],
        caseIds: [...caseIds],
        requestedDate: seed.scheduledDate,
        requestedTime: seed.scheduledTime,
        remarks: seed.remarks,
        priority: "High",
        triageStatus: "Pending Vet Triage",
        createdAt: seed.scheduledDate,
      });
    }

    schedules.push({
      id: seed.id,
      scheduleType: seed.scheduleType,
      animalIds: seed.animalIds,
      scheduledDate: seed.scheduledDate,
      scheduledTime: seed.scheduledTime,
      remarks: seed.remarks,
      statusOverride: "Active",
      examinationIds: examIds,
      caseIds,
      urgentRequestId: urgentReqId,
      createdAt: seed.scheduledDate,
      createdBy: "Facility Admin",
    });
  }

  // Ensure initial Requests from Veterinarian exist (Follow-up Examination + Reschedule Request)
  const pyt3Exam = vetStore.examinations.find((e) => e.animalId === "PYT-003");
  if (!vetStore.followUpRequests.some((r) => r.id === "FUR-100")) {
    const iguCase: MedicalCase = {
      id: "CASE-199",
      animalId: "IGU-001",
      reportedConcern: "Post-treatment evaluation following topical skin care",
      priority: "Medium",
      status: "Monitoring",
      openedAt: twoDaysAgo,
      attendingVet: "Dr. Sarah Reyes",
      notes: "Recommend follow-up clearance check before breeding pairing.",
    };
    vetStore.medicalCases.unshift(iguCase);

    const followUpReq: FollowUpRequestRecord = {
      id: "FUR-100",
      animalId: "IGU-001",
      caseId: iguCase.id,
      examinationId: null,
      reason: "Post-treatment evaluation",
      recommendedTimeframe: "Within 3 days",
      notes: "Verify skin recovery and appetite prior to enclosure pairing.",
      requestedBy: "Dr. Sarah Reyes",
      requestedAt: yesterday,
      status: "Pending Admin Approval",
    };
    vetStore.followUpRequests.unshift(followUpReq);
  }

  if (pyt3Exam && !vetStore.rescheduleRequests.some((r) => r.id === "RSC-100")) {
    const rescheduleReq: RescheduleRequestRecord = {
      id: "RSC-100",
      targetType: "checkup",
      targetId: pyt3Exam.id,
      animalId: "PYT-003",
      currentDate: pyt3Exam.scheduledDate,
      currentTime: pyt3Exam.scheduledTime,
      requestedDate: sixDaysAhead,
      requestedTime: "10:00 AM",
      reason: "Allow complete post-shed rest window prior to handling.",
      requestedBy: "Dr. Sarah Reyes",
      requestedAt: twoDaysAgo,
      status: "Pending Admin Approval",
    };
    vetStore.rescheduleRequests.unshift(rescheduleReq);
  }

  const maleById = new Map(getAdminAnimals().map((a) => [a.id, a]));
  const iguImg = "/images/animals/animal_green_iguana_1797384518731.jpg";
  const pytImg = "/images/animals/animal_ball_python_1797384519353.jpg";
  const gckImg = "/images/animals/animal_leopard_gecko_1797384518618.jpg";
  const drgImg = "/images/animals/animal_bearded_dragon_1797384519062.jpg";

  const p1Criteria = buildBaselineCriteria({
    male: maleById.get("IGU-001"),
    female: maleById.get("IGU-002"),
    preVerified: true,
  });
  const p2Criteria = buildBaselineCriteria({
    male: maleById.get("PYT-001"),
    female: maleById.get("PYT-002"),
    preVerified: false,
  }).map((c) => (c.key === "lineage" ? { ...c, state: "Verified" as const } : c));
  const p3Criteria = buildBaselineCriteria({
    male: maleById.get("GCK-002"),
    female: maleById.get("GCK-001"),
    preVerified: false,
  });

  // Seed Breeding Pairs aligned with verified animal records
  const breedingPairs: BreedingPairRecord[] = [
    {
      id: "BRD-01",
      pairCode: "P-001",
      species: "Green Iguana",
      maleId: "IGU-001",
      maleName: "Verde",
      maleImage: iguImg,
      femaleId: "IGU-002",
      femaleName: "Solana",
      femaleImage: iguImg,
      enclosureId: "ENC-001",
      enclosureName: "Iguana Enclosure",
      facilityId: "FAC-01",
      facilityName: "Main Facility – Owner's Residence",
      readiness: evaluateReadinessFromCriteria(p1Criteria),
      status: "Active",
      readinessCriteria: p1Criteria,
      stage: "Incubation",
      targetDate: addDaysToIso(today, 29),
      summary: "Confirmed breeding pair in active egg incubation inside ENC-001.",
      assessedBy: "Dr. Sarah Reyes",
      assessedAt: sixDaysAgo,
      updatedAt: today,
    },
    {
      id: "BRD-02",
      pairCode: "P-002",
      species: "Ball Python",
      maleId: "PYT-001",
      maleName: "Saffron",
      maleImage: pytImg,
      femaleId: "PYT-002",
      femaleName: "Nyx",
      femaleImage: pytImg,
      enclosureId: "ENC-003",
      enclosureName: "Ball Python Enclosure",
      facilityId: "FAC-01",
      facilityName: "Main Facility – Owner's Residence",
      readiness: evaluateReadinessFromCriteria(p2Criteria),
      status: "Active",
      readinessCriteria: p2Criteria,
      stage: "Courtship",
      targetDate: addDaysToIso(today, 45),
      summary: "Pending veterinary pre-breeding clearance & seasonal introduction notes.",
      assessedBy: "Facility Admin",
      assessedAt: yesterday,
      updatedAt: yesterday,
    },
    {
      id: "BRD-03",
      pairCode: "P-003",
      species: "Leopard Gecko",
      maleId: "GCK-002",
      maleName: "Mochi",
      maleImage: gckImg,
      femaleId: "GCK-001",
      femaleName: "Cheddar",
      femaleImage: gckImg,
      enclosureId: "ENC-005",
      enclosureName: "Front Iguana & Gecko Terrarium",
      facilityId: "FAC-02",
      facilityName: "Front Store",
      readiness: evaluateReadinessFromCriteria(p3Criteria),
      status: "For Setup",
      readinessCriteria: p3Criteria,
      stage: "Courtship",
      targetDate: addDaysToIso(today, 60),
      summary: "Male specimen still at Subadult stage; enclosure lay-box setup pending.",
      updatedAt: yesterday,
    },
    {
      id: "BRD-04",
      pairCode: "P-004",
      species: "Bearded Dragon",
      maleId: "DRG-002",
      maleName: "Ember",
      maleImage: drgImg,
      femaleId: "DRG-001",
      femaleName: "Spike",
      femaleImage: drgImg,
      enclosureId: "ENC-002",
      enclosureName: "Bearded Dragon Enclosure",
      facilityId: "FAC-01",
      facilityName: "Main Facility – Owner's Residence",
      readiness: "Potentially Ready",
      status: "Completed",
      readinessCriteria: buildBaselineCriteria({
        male: maleById.get("DRG-002"),
        female: maleById.get("DRG-001"),
        preVerified: true,
      }),
      stage: "Post-Natal Care",
      targetDate: yesterday,
      summary: "Completed clutch cycle BC-002 with 83.3% hatch rate.",
      assessedBy: "Dr. Sarah Reyes",
      assessedAt: addDaysToIso(today, -65),
      updatedAt: yesterday,
    },
  ];

  // Seed Active Cycles & Completed Cycles
  const cycle1Start = addDaysToIso(today, -27);
  const cycle1Expected = addDaysToIso(cycle1Start, 56);
  const cycle2Start = addDaysToIso(today, -12);
  const cycle2Expected = addDaysToIso(cycle2Start, 58);
  const completedStart = addDaysToIso(today, -60);

  const breedingCycles: BreedingCycleRecord[] = [
    {
      id: "BC-005",
      pairId: "BRD-01",
      pairCode: "P-001",
      species: "Green Iguana",
      maleId: "IGU-001",
      femaleId: "IGU-002",
      enclosureId: "ENC-001",
      cycleName: "IGU Breeding – Dec 2026",
      lifecycleStatus: "Active",
      stage: "Incubation",
      progressPercent: 60,
      breedingDate: addDaysToIso(today, -35),
      breedingObservations: "Observed sustained courtship and successful pairing.",
      eggsLaid: 12,
      litterCount: null,
      fertileEggs: 10,
      slugs: 2,
      incubationStartDate: cycle1Start,
      incubationPeriodDays: 56,
      expectedHatchDate: cycle1Expected,
      incubationNotes: "Substrate moisture steady; incubator maintained at 29.5°C.",
      totalEggs: 12,
      hatchedCount: null,
      notHatchedCount: null,
      infertileSlugs: 2,
      hatchRatePercent: null,
      actualHatchDate: null,
      outcome: "Ongoing",
      dateCompleted: null,
      registeredHatchlingIds: [],
      updatedAt: today,
    },
    {
      id: "BC-006",
      pairId: "BRD-02",
      pairCode: "P-002",
      species: "Ball Python",
      maleId: "PYT-001",
      femaleId: "PYT-002",
      enclosureId: "ENC-003",
      cycleName: "PYT Seasonal Clutch",
      lifecycleStatus: "Active",
      stage: "Eggs",
      progressPercent: 40,
      breedingDate: addDaysToIso(today, -20),
      breedingObservations: "Pre-lay shed recorded cleanly.",
      eggsLaid: 7,
      litterCount: null,
      fertileEggs: 6,
      slugs: 1,
      incubationStartDate: cycle2Start,
      incubationPeriodDays: 58,
      expectedHatchDate: cycle2Expected,
      incubationNotes: "Sphagnum lay box prepared inside ENC-003.",
      totalEggs: 7,
      hatchedCount: null,
      notHatchedCount: null,
      infertileSlugs: 1,
      hatchRatePercent: null,
      actualHatchDate: null,
      outcome: "Ongoing",
      dateCompleted: null,
      registeredHatchlingIds: [],
      updatedAt: yesterday,
    },
    {
      id: "BC-002",
      pairId: "BRD-04",
      pairCode: "P-004",
      species: "Bearded Dragon",
      maleId: "DRG-002",
      femaleId: "DRG-001",
      enclosureId: "ENC-002",
      cycleName: "DRG Autumn Clutch",
      lifecycleStatus: "Completed",
      stage: "Hatch",
      progressPercent: 100,
      breedingDate: addDaysToIso(today, -72),
      breedingObservations: "Calm breeding session under full UVB cycle.",
      eggsLaid: 12,
      litterCount: null,
      fertileEggs: 11,
      slugs: 1,
      incubationStartDate: completedStart,
      incubationPeriodDays: 58,
      expectedHatchDate: yesterday,
      incubationNotes: "Consistent 29°C / 75% humidity profile.",
      totalEggs: 12,
      hatchedCount: 10,
      notHatchedCount: 2,
      infertileSlugs: 1,
      hatchRatePercent: 83.3,
      actualHatchDate: yesterday,
      outcome: "Completed",
      dateCompleted: yesterday,
      registeredHatchlingIds: ["DRG-004"],
      updatedAt: yesterday,
    },
  ];

  return {
    schedules,
    urgentRequests,
    breedingPairs,
    breedingCycles,
  };
}

export const healthBreedingStore = createInitialHealthBreedingStore();

export function getSelectableAnimals(): SelectableScheduleAnimal[] {
  const adminAnimals = getAdminAnimals().filter((a) => !a.archived);
  const byId = new Map<string, SelectableScheduleAnimal>();

  for (const a of adminAnimals) {
    byId.set(a.id, {
      id: a.id,
      name: a.name || a.id,
      species: a.species,
      sex: a.sex,
      facilityId: a.facilityId,
      facilityName: a.facilityName,
      enclosureId: a.enclosureId,
      enclosureName: a.enclosureName,
      image: a.image,
      healthStatus: a.healthStatus,
    });
  }

  for (const v of vetStore.animals) {
    if (v.archived || byId.has(v.id)) continue;
    const enc = v.enclosureId
      ? facilityStore.enclosures.find((e) => e.id === v.enclosureId) ?? null
      : null;
    const fac = enc
      ? facilityStore.facilities.find((f) => f.id === enc.facilityId) ?? null
      : null;

    byId.set(v.id, {
      id: v.id,
      name: v.name || v.id,
      species: v.species,
      sex: v.gender,
      facilityId: fac?.id ?? null,
      facilityName: fac?.name ?? null,
      enclosureId: enc?.id ?? v.enclosureId,
      enclosureName: enc?.name ?? null,
      image: v.image,
      healthStatus: v.status,
    });
  }

  return Array.from(byId.values()).sort((a, b) =>
    a.id.localeCompare(b.id, undefined, { numeric: true }),
  );
}

export function getEnrichedVetSchedules(): EnrichedVetSchedule[] {
  const todayIso = getLocalDateISO(0);
  const selectableMap = new Map(getSelectableAnimals().map((a) => [a.id, a]));

  const enriched = healthBreedingStore.schedules.map((sch) => {
    const status = computeScheduleStatus(sch, todayIso);
    const animals = sch.animalIds.map((id, index) => {
      const info = selectableMap.get(id);
      const exId = sch.examinationIds[index] ?? null;
      const exRecord = exId
        ? vetStore.examinations.find((e) => e.id === exId)
        : undefined;
      return {
        id,
        name: info?.name ?? id,
        species: info?.species ?? "Wildlife",
        image: info?.image ?? "/images/animals/animal_green_iguana_1797384518731.jpg",
        enclosureId: info?.enclosureId ?? null,
        facilityName: info?.facilityName ?? null,
        examinationId: exId,
        examinationStatus: exRecord?.status ?? "Scheduled",
        caseId: exRecord?.caseId ?? sch.caseIds[index] ?? null,
      };
    });

    return {
      id: sch.id,
      scheduleType: sch.scheduleType,
      animalIds: [...sch.animalIds],
      animalSummaryLabel: sch.animalIds.join(", "),
      animals,
      scheduledDate: sch.scheduledDate,
      scheduledTime: sch.scheduledTime,
      remarks: sch.remarks,
      status,
      examinationIds: [...sch.examinationIds],
      caseIds: [...sch.caseIds],
      urgentRequestId: sch.urgentRequestId,
      createdAt: sch.createdAt,
      createdBy: sch.createdBy,
    };
  });

  // Sort strictly earliest date first by default
  return enriched.sort((a, b) => {
    const dateCmp = a.scheduledDate.localeCompare(b.scheduledDate);
    if (dateCmp !== 0) return dateCmp;
    const timeCmp = parseTimeToMinutes(a.scheduledTime) - parseTimeToMinutes(b.scheduledTime);
    if (timeCmp !== 0) return timeCmp;
    return a.id.localeCompare(b.id);
  });
}

export function getHealthBreedingPayload() {
  const schedules = getEnrichedVetSchedules();
  const selectableAnimals = getSelectableAnimals();
  const animalMap = new Map(selectableAnimals.map((a) => [a.id, a]));

  const summary = {
    upcoming: schedules.filter((s) => s.status === "Upcoming").length,
    due: schedules.filter((s) => s.status === "Due").length,
    overdue: schedules.filter((s) => s.status === "Overdue").length,
  };

  const observations = vetStore.observationReports.map((obs) => {
    const animal = animalMap.get(obs.animalId);
    const displayPriority: "High" | "Medium" | "Low" =
      obs.priority === "High"
        ? "High"
        : obs.priority === "Medium"
          ? "Medium"
          : "Low";
    return {
      ...obs,
      displayPriority,
      animalName: animal?.name ?? obs.animalId,
      species: animal?.species ?? "Wildlife",
      image: animal?.image ?? "/images/animals/animal_green_iguana_1797384518731.jpg",
    };
  });

  const followUpRequests = vetStore.followUpRequests.map((req) => {
    const animal = animalMap.get(req.animalId);
    return {
      ...req,
      animalName: animal?.name ?? req.animalId,
      species: animal?.species ?? "Wildlife",
      image: animal?.image ?? "/images/animals/animal_green_iguana_1797384518731.jpg",
    };
  });

  const rescheduleRequests = vetStore.rescheduleRequests.map((req) => {
    const animal = animalMap.get(req.animalId);
    return {
      ...req,
      animalName: animal?.name ?? req.animalId,
      species: animal?.species ?? "Wildlife",
      image: animal?.image ?? "/images/animals/animal_green_iguana_1797384518731.jpg",
    };
  });

  return {
    schedules,
    summary,
    urgentRequests: healthBreedingStore.urgentRequests,
    observations,
    followUpRequests,
    rescheduleRequests,
    breedingPairs: healthBreedingStore.breedingPairs,
    breedingCycles: healthBreedingStore.breedingCycles,
    breedingForecast: computeBreedingForecast(),
    selectableAnimals,
    facilities: facilityStore.facilities.map((f) => ({ id: f.id, name: f.name })),
    enclosures: facilityStore.enclosures.map((e) => ({
      id: e.id,
      name: e.name,
      facilityId: e.facilityId,
    })),
    speciesOptions: Array.from(new Set(selectableAnimals.map((a) => a.species))).sort(),
  };
}

export function computeBreedingForecast(): BreedingForecastSummary {
  const activeCycles = healthBreedingStore.breedingCycles.filter(
    (c) => c.lifecycleStatus === "Active",
  );
  const withDates = activeCycles
    .filter((c) => Boolean(c.expectedHatchDate))
    .sort((a, b) =>
      (a.expectedHatchDate ?? "").localeCompare(b.expectedHatchDate ?? ""),
    );

  const estimatedExpectedOffspring = activeCycles.reduce(
    (sum, c) => sum + (c.fertileEggs ?? c.eggsLaid ?? 0),
    0,
  );
  const nearest = withDates[0];

  return {
    isEstimateOnly: true,
    expectedHatchingsCount: withDates.length > 0 ? withDates.length : activeCycles.length,
    estimatedExpectedOffspring,
    supplyForecastSummary: "Incubation media, food, enclosures",
    supplyItems: [
      {
        item: "Incubation Media (Vermiculite / Perlite)",
        estimatedQuantity: `${Math.max(2, activeCycles.length * 2)} trays`,
        purpose: `Estimated for ${activeCycles.length} active clutch${activeCycles.length === 1 ? "" : "es"}`,
      },
      {
        item: "Juvenile Feed & Calcium Supplements",
        estimatedQuantity: `${Math.max(1, Math.ceil(estimatedExpectedOffspring / 5))} weeks supply`,
        purpose: `Based on ~${estimatedExpectedOffspring} estimated viable offspring`,
      },
      {
        item: "Nursery / Hatchling Enclosures",
        estimatedQuantity: `${Math.max(2, Math.ceil(estimatedExpectedOffspring / 4))} grow-out units`,
        purpose: "Separate nursery housing forecast (estimate only)",
      },
    ],
    nearestUpcomingHatch: nearest && nearest.expectedHatchDate
      ? {
          cycleId: nearest.id,
          pairCode: nearest.pairCode,
          species: nearest.species,
          expectedHatchDate: nearest.expectedHatchDate,
        }
      : null,
  };
}

export interface CreateVetSchedulePayload {
  animalIds: string[];
  scheduledDate: string;
  scheduledTime: string;
  scheduleType: VetScheduleType;
  remarks?: string;
  createdBy?: string;
}

export function createVetScheduleInStore(
  payload: CreateVetSchedulePayload,
):
  | {
      ok: true;
      schedule: EnrichedVetSchedule;
      urgentRequest: UrgentVetRequestRecord | null;
    }
  | { ok: false; error: string } {
  const uniqueAnimalIds = Array.from(
    new Set((payload.animalIds ?? []).map((id) => id.trim()).filter(Boolean)),
  );
  const scheduledDate = payload.scheduledDate?.trim();
  const scheduledTime = payload.scheduledTime?.trim();
  const scheduleType: VetScheduleType =
    payload.scheduleType === "Urgent" ? "Urgent" : "Routine";
  const remarks = payload.remarks?.trim() || "";

  if (uniqueAnimalIds.length === 0) {
    return { ok: false, error: "Select at least one animal to schedule a checkup." };
  }
  if (!scheduledDate) {
    return { ok: false, error: "Schedule Date is required." };
  }
  if (!scheduledTime) {
    return { ok: false, error: "Schedule Time is required." };
  }

  const selectableSet = new Set(getSelectableAnimals().map((a) => a.id));
  for (const id of uniqueAnimalIds) {
    if (!selectableSet.has(id)) {
      return { ok: false, error: `Animal "${id}" was not found in the registry.` };
    }
  }

  const nextScheduleSeq = 242 + healthBreedingStore.schedules.length;
  const scheduleId = `VET-2026-${String(nextScheduleSeq).padStart(4, "0")}`;

  const examIds: string[] = [];
  const caseIds: string[] = [];

  // Each selected animal retains its own individual veterinary examination and medical record
  for (const animalId of uniqueAnimalIds) {
    syncAnimalToVetStore(animalId);

    let linkedCaseId: string | null = null;
    if (scheduleType === "Urgent") {
      const urgentCase = ensureUrgentMedicalCase({
        animalId,
        remarks,
      });
      linkedCaseId = urgentCase.id;
      caseIds.push(urgentCase.id);
    }

    const exam = buildIndividualExamination({
      animalId,
      scheduleType,
      scheduledDate,
      scheduledTime,
      remarks,
      caseId: linkedCaseId,
    });
    examIds.push(exam.id);
  }

  let urgentRequest: UrgentVetRequestRecord | null = null;
  if (scheduleType === "Urgent") {
    urgentRequest = {
      id: `URG-2026-${101 + healthBreedingStore.urgentRequests.length}`,
      scheduleId,
      animalIds: [...uniqueAnimalIds],
      examinationIds: [...examIds],
      caseIds: [...caseIds],
      requestedDate: scheduledDate,
      requestedTime: scheduledTime,
      remarks: remarks || "Urgent veterinary triage requested by Admin",
      priority: "High",
      triageStatus: "Pending Vet Triage",
      createdAt: getLocalDateISO(0),
    };
    healthBreedingStore.urgentRequests.unshift(urgentRequest);
  }

  const record: VetScheduleRecord = {
    id: scheduleId,
    scheduleType,
    animalIds: uniqueAnimalIds,
    scheduledDate,
    scheduledTime,
    remarks,
    statusOverride: "Active",
    examinationIds: examIds,
    caseIds,
    urgentRequestId: urgentRequest?.id ?? null,
    createdAt: getLocalDateISO(0),
    createdBy: payload.createdBy?.trim() || "Facility Admin",
  };

  healthBreedingStore.schedules.push(record);
  const enriched = getEnrichedVetSchedules().find((s) => s.id === scheduleId)!;
  return { ok: true, schedule: enriched, urgentRequest };
}

export function updateVetScheduleInStore(
  scheduleId: string,
  updates: {
    scheduledDate?: string;
    scheduledTime?: string;
    remarks?: string;
    statusOverride?: "Active" | "Completed" | "Cancelled";
  },
): { ok: true; schedule: EnrichedVetSchedule } | { ok: false; error: string } {
  const target = healthBreedingStore.schedules.find((s) => s.id === scheduleId);
  if (!target) {
    return { ok: false, error: "Veterinary schedule not found." };
  }

  if (updates.scheduledDate?.trim()) {
    target.scheduledDate = updates.scheduledDate.trim();
  }
  if (updates.scheduledTime?.trim()) {
    target.scheduledTime = updates.scheduledTime.trim();
  }
  if (updates.remarks !== undefined) {
    target.remarks = updates.remarks.trim();
  }
  if (
    updates.statusOverride === "Active" ||
    updates.statusOverride === "Completed" ||
    updates.statusOverride === "Cancelled"
  ) {
    target.statusOverride = updates.statusOverride;
  }

  // Propagate date, time, remarks, or status updates to each animal's individual examination record
  for (const examId of target.examinationIds) {
    const exam = vetStore.examinations.find((e) => e.id === examId);
    if (!exam) continue;
    exam.scheduledDate = target.scheduledDate;
    exam.scheduledTime = target.scheduledTime;
    if (updates.remarks !== undefined && target.remarks) {
      exam.reason = target.remarks;
    }
    if (updates.statusOverride === "Cancelled") {
      exam.status = "Cancelled";
    } else if (updates.statusOverride === "Completed") {
      exam.status = "Completed";
    } else if (updates.statusOverride === "Active" && exam.status === "Cancelled") {
      exam.status = "Scheduled";
    }
  }

  const enriched = getEnrichedVetSchedules().find((s) => s.id === scheduleId)!;
  return { ok: true, schedule: enriched };
}

export function createBreedingPairInStore(payload: {
  species: string;
  femaleId: string;
  maleId: string;
  enclosureId?: string;
  summary?: string;
}): { ok: true; pair: BreedingPairRecord } | { ok: false; error: string } {
  const species = payload.species?.trim();
  const femaleId = payload.femaleId?.trim();
  const maleId = payload.maleId?.trim();

  if (!species || !femaleId || !maleId) {
    return {
      ok: false,
      error: "Species, male animal, and female animal are required.",
    };
  }
  if (femaleId === maleId) {
    return { ok: false, error: "Select two distinct animals for a breeding pair." };
  }

  const adminAnimalMap = new Map(getAdminAnimals().map((a) => [a.id, a]));
  const maleAdmin = adminAnimalMap.get(maleId) ?? null;
  const femaleAdmin = adminAnimalMap.get(femaleId) ?? null;
  const selectableMap = new Map(getSelectableAnimals().map((a) => [a.id, a]));
  const female = selectableMap.get(femaleId);
  const male = selectableMap.get(maleId);

  if (!female || !male) {
    return { ok: false, error: "Selected animal IDs were not found in the registry." };
  }
  if (male.species !== species || female.species !== species) {
    return { ok: false, error: `Both animals must belong to ${species}.` };
  }
  if (male.sex !== "Male") {
    return {
      ok: false,
      error: `Selected male specimen (${male.id}) does not have a verified Male sex (${male.sex}).`,
    };
  }
  if (female.sex !== "Female") {
    return {
      ok: false,
      error: `Selected female specimen (${female.id}) does not have a verified Female sex (${female.sex}).`,
    };
  }

  const targetEncId =
    payload.enclosureId?.trim() ||
    female.enclosureId ||
    male.enclosureId ||
    facilityStore.enclosures[0]?.id ||
    "ENC-001";
  const enc =
    facilityStore.enclosures.find((e) => e.id === targetEncId) ??
    facilityStore.enclosures[0];
  const fac = enc
    ? facilityStore.facilities.find((f) => f.id === enc.facilityId)
    : undefined;

  const criteria = buildBaselineCriteria({
    male: maleAdmin,
    female: femaleAdmin,
    preVerified: false,
  });
  const readiness = evaluateReadinessFromCriteria(criteria);

  const seq = healthBreedingStore.breedingPairs.length + 1;
  const created: BreedingPairRecord = {
    id: `BRD-${String(seq).padStart(2, "0")}`,
    pairCode: `P-${String(seq).padStart(3, "0")}`,
    species,
    femaleId,
    femaleName: female.name || femaleId,
    femaleImage: female.image,
    maleId,
    maleName: male.name || maleId,
    maleImage: male.image,
    enclosureId: enc?.id ?? targetEncId,
    enclosureName: enc?.name ?? "Breeding Enclosure",
    facilityId: fac?.id ?? enc?.facilityId ?? "FAC-01",
    facilityName: fac?.name ?? "Main Facility",
    readiness,
    status: readiness === "Potentially Ready" ? "Active" : "For Setup",
    readinessCriteria: criteria,
    stage: "Courtship",
    targetDate: getLocalDateISO(30),
    summary:
      payload.summary?.trim() ||
      `Pair ${maleId} × ${femaleId} created; pending Check Readiness review.`,
    updatedAt: getLocalDateISO(0),
  };

  healthBreedingStore.breedingPairs.unshift(created);
  return { ok: true, pair: created };
}

export function assessPairReadinessInStore(
  pairId: string,
  payload: {
    criteria: Array<{
      key: ReadinessCriterionKey;
      state: ReadinessCriterionState;
      detail?: string;
    }>;
    assessedBy?: string;
  },
): { ok: true; pair: BreedingPairRecord } | { ok: false; error: string } {
  const pair = healthBreedingStore.breedingPairs.find(
    (p) => p.id === pairId || p.pairCode === pairId,
  );
  if (!pair) {
    return { ok: false, error: "Breeding pair not found." };
  }

  const incomingMap = new Map(payload.criteria.map((c) => [c.key, c]));
  pair.readinessCriteria = pair.readinessCriteria.map((existing) => {
    const patch = incomingMap.get(existing.key);
    if (!patch) return existing;
    return {
      ...existing,
      state: patch.state,
      detail: patch.detail?.trim() || existing.detail,
    };
  });

  pair.readiness = evaluateReadinessFromCriteria(pair.readinessCriteria);
  pair.status = pair.readiness === "Potentially Ready" ? "Active" : pair.status;
  pair.assessedBy = payload.assessedBy?.trim() || "Facility Admin";
  pair.assessedAt = getLocalDateISO(0);
  pair.updatedAt = getLocalDateISO(0);

  return { ok: true, pair };
}

export function updateBreedingPairInStore(
  pairId: string,
  updates: {
    stage?: BreedingPairRecord["stage"];
    status?: PairOperationalStatus;
    targetDate?: string;
    summary?: string;
  },
): { ok: true; pair: BreedingPairRecord } | { ok: false; error: string } {
  const pair = healthBreedingStore.breedingPairs.find(
    (p) => p.id === pairId || p.pairCode === pairId,
  );
  if (!pair) {
    return { ok: false, error: "Breeding pair record not found." };
  }
  if (updates.stage) pair.stage = updates.stage;
  if (updates.status) pair.status = updates.status;
  if (updates.targetDate?.trim()) pair.targetDate = updates.targetDate.trim();
  if (updates.summary !== undefined) pair.summary = updates.summary.trim();
  pair.updatedAt = getLocalDateISO(0);
  return { ok: true, pair };
}

export function startBreedingCycleInStore(payload: {
  pairId: string;
  cycleName: string;
  breedingDate: string;
  observations?: string;
}): { ok: true; cycle: BreedingCycleRecord } | { ok: false; error: string } {
  const pair = healthBreedingStore.breedingPairs.find(
    (p) => p.id === payload.pairId || p.pairCode === payload.pairId,
  );
  if (!pair) {
    return { ok: false, error: "Selected breeding pair was not found." };
  }
  if (pair.readiness === "Not Ready" || pair.readiness === "Insufficient Data") {
    return {
      ok: false,
      error: `Cannot start a cycle while pair ${pair.pairCode} readiness is "${pair.readiness}". Complete Check Readiness first.`,
    };
  }
  const cycleName = payload.cycleName?.trim();
  const breedingDate = payload.breedingDate?.trim();
  if (!cycleName || !breedingDate) {
    return { ok: false, error: "Cycle Name and actual Breeding Date are required." };
  }
  const todayIso = getLocalDateISO(0);
  if (breedingDate > todayIso) {
    return {
      ok: false,
      error: "Actual Breeding Date cannot be in the future; record breeding events only after they occur.",
    };
  }

  const nextNum = 5 + healthBreedingStore.breedingCycles.length + 1;
  const cycleId = `BC-${String(nextNum).padStart(3, "0")}`;
  const created: BreedingCycleRecord = {
    id: cycleId,
    pairId: pair.id,
    pairCode: pair.pairCode,
    species: pair.species,
    maleId: pair.maleId,
    femaleId: pair.femaleId,
    enclosureId: pair.enclosureId,
    cycleName,
    lifecycleStatus: "Active",
    stage: "Breeding",
    progressPercent: 25,
    breedingDate,
    breedingObservations: payload.observations?.trim() || "",
    eggsLaid: null,
    litterCount: null,
    fertileEggs: null,
    slugs: null,
    incubationStartDate: null,
    incubationPeriodDays: null,
    expectedHatchDate: null,
    incubationNotes: "",
    totalEggs: null,
    hatchedCount: null,
    notHatchedCount: null,
    infertileSlugs: null,
    hatchRatePercent: null,
    actualHatchDate: null,
    outcome: "Ongoing",
    dateCompleted: null,
    registeredHatchlingIds: [],
    updatedAt: todayIso,
  };

  pair.status = "Active";
  pair.updatedAt = todayIso;
  healthBreedingStore.breedingCycles.unshift(created);
  return { ok: true, cycle: created };
}

export function updateBreedingCycleInStore(
  cycleId: string,
  updates: {
    stage?: BreedingCycleStage;
    breedingDate?: string;
    breedingObservations?: string;
    eggsLaid?: number | null;
    litterCount?: number | null;
    fertileEggs?: number | null;
    slugs?: number | null;
    incubationStartDate?: string | null;
    incubationPeriodDays?: number | null;
    expectedHatchDate?: string | null;
    incubationNotes?: string;
    totalEggs?: number | null;
    hatchedCount?: number | null;
    notHatchedCount?: number | null;
    infertileSlugs?: number | null;
    actualHatchDate?: string | null;
  },
): { ok: true; cycle: BreedingCycleRecord } | { ok: false; error: string } {
  const cycle = healthBreedingStore.breedingCycles.find((c) => c.id === cycleId);
  if (!cycle) {
    return { ok: false, error: "Breeding cycle not found." };
  }

  const todayIso = getLocalDateISO(0);
  if (updates.breedingDate !== undefined && updates.breedingDate.trim()) {
    if (updates.breedingDate.trim() > todayIso) {
      return {
        ok: false,
        error: "Actual Breeding Date cannot be set in the future.",
      };
    }
    cycle.breedingDate = updates.breedingDate.trim();
  }
  if (updates.breedingObservations !== undefined) {
    cycle.breedingObservations = updates.breedingObservations.trim();
  }

  if (updates.eggsLaid !== undefined) cycle.eggsLaid = updates.eggsLaid;
  if (updates.litterCount !== undefined) cycle.litterCount = updates.litterCount;
  if (updates.fertileEggs !== undefined) cycle.fertileEggs = updates.fertileEggs;
  if (updates.slugs !== undefined) cycle.slugs = updates.slugs;

  if (updates.incubationStartDate !== undefined) {
    const startVal = updates.incubationStartDate?.trim() || null;
    if (startVal && startVal > todayIso) {
      return {
        ok: false,
        error: "Incubation Start Date cannot be in the future.",
      };
    }
    cycle.incubationStartDate = startVal;
  }
  if (updates.incubationPeriodDays !== undefined) {
    cycle.incubationPeriodDays = updates.incubationPeriodDays;
  }
  if (updates.incubationNotes !== undefined) {
    cycle.incubationNotes = updates.incubationNotes.trim();
  }

  if (updates.expectedHatchDate !== undefined) {
    cycle.expectedHatchDate = updates.expectedHatchDate?.trim() || null;
  } else if (cycle.incubationStartDate && cycle.incubationPeriodDays) {
    cycle.expectedHatchDate = addDaysToIso(
      cycle.incubationStartDate,
      Number(cycle.incubationPeriodDays),
    );
  }

  if (updates.totalEggs !== undefined) cycle.totalEggs = updates.totalEggs;
  if (updates.hatchedCount !== undefined) cycle.hatchedCount = updates.hatchedCount;
  if (updates.notHatchedCount !== undefined) cycle.notHatchedCount = updates.notHatchedCount;
  if (updates.infertileSlugs !== undefined) cycle.infertileSlugs = updates.infertileSlugs;
  if (updates.actualHatchDate !== undefined) {
    const hatchVal = updates.actualHatchDate?.trim() || null;
    if (hatchVal && hatchVal > todayIso) {
      return {
        ok: false,
        error: "Actual Hatch Date cannot be in the future.",
      };
    }
    cycle.actualHatchDate = hatchVal;
  }

  if (
    cycle.totalEggs !== null &&
    cycle.totalEggs > 0 &&
    cycle.hatchedCount !== null &&
    cycle.hatchedCount >= 0
  ) {
    if (cycle.hatchedCount > cycle.totalEggs) {
      return {
        ok: false,
        error: "Hatched count cannot exceed Total Eggs.",
      };
    }
    cycle.notHatchedCount =
      updates.notHatchedCount !== undefined && updates.notHatchedCount !== null
        ? updates.notHatchedCount
        : Math.max(0, cycle.totalEggs - cycle.hatchedCount);
    cycle.hatchRatePercent = Number(
      ((cycle.hatchedCount / cycle.totalEggs) * 100).toFixed(1),
    );
  }

  if (updates.stage) {
    cycle.stage = updates.stage;
  }
  const progressByStage: Record<BreedingCycleStage, number> = {
    Breeding: 25,
    Eggs: 40,
    Incubation: 60,
    Hatch: 90,
  };
  if (cycle.lifecycleStatus === "Completed") {
    cycle.progressPercent = 100;
  } else {
    cycle.progressPercent = progressByStage[cycle.stage];
  }

  cycle.updatedAt = todayIso;
  return { ok: true, cycle };
}

export function completeBreedingCycleInStore(
  cycleId: string,
): { ok: true; cycle: BreedingCycleRecord } | { ok: false; error: string } {
  const cycle = healthBreedingStore.breedingCycles.find((c) => c.id === cycleId);
  if (!cycle) {
    return { ok: false, error: "Breeding cycle not found." };
  }
  if (
    cycle.totalEggs === null ||
    cycle.hatchedCount === null ||
    !cycle.actualHatchDate
  ) {
    return {
      ok: false,
      error:
        "Record actual Total Eggs, Hatched count, and Actual Hatch Date before completing this breeding cycle.",
    };
  }

  const todayIso = getLocalDateISO(0);
  cycle.lifecycleStatus = "Completed";
  cycle.stage = "Hatch";
  cycle.progressPercent = 100;
  cycle.outcome = "Completed";
  cycle.dateCompleted = cycle.actualHatchDate || todayIso;
  cycle.updatedAt = todayIso;

  const pair = healthBreedingStore.breedingPairs.find((p) => p.id === cycle.pairId);
  if (pair) {
    pair.status = "Completed";
    pair.stage = "Post-Natal Care";
    pair.updatedAt = todayIso;
  }

  return { ok: true, cycle };
}

export function registerCycleHatchlingsInStore(
  cycleId: string,
  payload: {
    hatchDate?: string;
    enclosureId?: string | null;
    entries: Array<{
      name?: string;
      sex?: "Male" | "Female" | "Unknown";
      morph?: string;
      weightKg?: number | null;
      lengthCm?: number | null;
    }>;
  },
):
  | {
      ok: true;
      cycle: BreedingCycleRecord;
      hatchlings: AdminAnimalRecord[];
    }
  | { ok: false; error: string } {
  const cycle = healthBreedingStore.breedingCycles.find((c) => c.id === cycleId);
  if (!cycle) {
    return { ok: false, error: "Breeding cycle not found." };
  }
  if (!Array.isArray(payload.entries) || payload.entries.length === 0) {
    return { ok: false, error: "Provide at least one hatchling entry to register." };
  }
  if (cycle.hatchedCount === null || cycle.hatchedCount <= 0) {
    return {
      ok: false,
      error: "Only successfully hatched offspring (Hatched > 0) can be registered.",
    };
  }

  const remainingSlots = Math.max(
    0,
    cycle.hatchedCount - cycle.registeredHatchlingIds.length,
  );
  if (payload.entries.length > remainingSlots) {
    return {
      ok: false,
      error: `Only ${remainingSlots} unregistered hatched offspring remain for cycle ${cycle.id}.`,
    };
  }

  const speciesRecord = animalStore.species.find(
    (s) => s.commonName.toLowerCase() === cycle.species.toLowerCase(),
  );
  if (!speciesRecord) {
    return { ok: false, error: `Species record for ${cycle.species} not found.` };
  }

  const hatchDate =
    payload.hatchDate?.trim() || cycle.actualHatchDate || getLocalDateISO(0);
  const batchResult = registerAnimalBatchInStore({
    acquisitionDate: hatchDate,
    source: "Captive Bred (In-House)",
    entries: payload.entries.map((entry) => ({
      speciesId: speciesRecord.id,
      birthDate: hatchDate,
      name: entry.name?.trim() || "",
      morph: entry.morph?.trim() || "Normal",
      sex: entry.sex ?? "Unknown",
      weightKg: entry.weightKg ?? null,
      lengthCm: entry.lengthCm ?? null,
      motherId: cycle.femaleId,
      fatherId: cycle.maleId,
      breedingCycleId: cycle.id,
      enclosureId: payload.enclosureId ?? cycle.enclosureId,
      notes: `Hatched in breeding cycle ${cycle.id} (${cycle.pairCode}: ${cycle.maleId} × ${cycle.femaleId})`,
    })),
  });

  if (!batchResult.ok) {
    return batchResult;
  }

  cycle.registeredHatchlingIds.push(...batchResult.animals.map((a) => a.id));
  cycle.updatedAt = getLocalDateISO(0);

  return {
    ok: true,
    cycle,
    hatchlings: batchResult.animals,
  };
}

export function syncRescheduledExamInHealthStore(params: {
  examinationId?: string | null;
  newDate?: string;
  newTime?: string;
}) {
  if (!params.examinationId || !params.newDate) return;
  const linkedSchedule = healthBreedingStore.schedules.find((s) =>
    s.examinationIds.includes(params.examinationId!),
  );
  if (!linkedSchedule) return;
  linkedSchedule.scheduledDate = params.newDate;
  if (params.newTime) {
    linkedSchedule.scheduledTime = params.newTime;
  }
}

export function syncFollowUpRequestInHealthStore(params: {
  animalId: string;
  scheduledDate: string;
  scheduledTime: string;
  reason: string;
  caseId: string;
}) {
  syncAnimalToVetStore(params.animalId);
  const exam = buildIndividualExamination({
    animalId: params.animalId,
    scheduleType: "Routine",
    scheduledDate: params.scheduledDate,
    scheduledTime: params.scheduledTime,
    remarks: `Follow-up Examination: ${params.reason}`,
    caseId: params.caseId,
  });

  const nextScheduleSeq = 242 + healthBreedingStore.schedules.length;
  const scheduleId = `VET-2026-${String(nextScheduleSeq).padStart(4, "0")}`;
  healthBreedingStore.schedules.push({
    id: scheduleId,
    scheduleType: "Routine",
    animalIds: [params.animalId],
    scheduledDate: params.scheduledDate,
    scheduledTime: params.scheduledTime,
    remarks: `Follow-up Examination: ${params.reason}`,
    statusOverride: "Active",
    examinationIds: [exam.id],
    caseIds: params.caseId ? [params.caseId] : [],
    urgentRequestId: null,
    createdAt: getLocalDateISO(0),
    createdBy: "Facility Admin",
  });
}
