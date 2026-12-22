import path from "path";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import {
    addTreatmentUpdateInStore,
    approveRescheduleRequestInStore,
    completeSteppedExaminationInStore,
    completeTreatmentInStore,
    createFollowUpRequestInStore,
    createRescheduleRequestInStore,
    scheduleFollowUpRequestInStore,
    updateTreatmentPlanInStore,
    vetStore,
    type AddTreatmentUpdatePayload,
    type ApproveRescheduleRequestPayload,
    type CompleteSteppedExaminationPayload,
    type CompleteTreatmentPayload,
    type CreateFollowUpRequestPayload,
    type ScheduleFollowUpRequestPayload,
    type UpdateTreatmentPlanPayload,
} from "./vetStore.js";
import {
    assignAnimalsToEnclosureInStore,
    createEnclosureInStore,
    createFacilityInStore,
    facilityStore,
    getEnrichedEnclosures,
    getEnrichedFacilities,
    moveAnimalBetweenEnclosuresInStore,
    moveAnimalsBetweenEnclosuresInStore,
    unassignAnimalFromEnclosureInStore,
    updateEnclosureConditionInStore,
    updateEnclosureInStore,
    updateFacilityInStore,
    type EnclosureCondition,
    type EnclosureOperationalStatus,
    type EnclosureType,
    type FacilityStatus,
} from "./facilityStore.js";
import {
    addSpeciesInStore,
    animalStore,
    getAdminAnimalById,
    getAdminAnimals,
    getInventoryRecords,
    registerAnimalBatchInStore,
    updateAdminAnimalInStore,
    updateSpeciesCareTemplateInStore,
    type BatchRegisterAnimalsPayload,
    type SpeciesCareTemplate,
} from "./animalStore.js";
import {
    assessPairReadinessInStore,
    completeBreedingCycleInStore,
    createBreedingPairInStore,
    createVetScheduleInStore,
    getHealthBreedingPayload,
    registerCycleHatchlingsInStore,
    startBreedingCycleInStore,
    syncFollowUpRequestInHealthStore,
    syncRescheduledExamInHealthStore,
    updateBreedingCycleInStore,
    updateBreedingPairInStore,
    updateVetScheduleInStore,
    type BreedingCycleStage,
    type BreedingPairRecord,
    type CreateVetSchedulePayload,
    type ReadinessCriterionKey,
    type ReadinessCriterionState,
} from "./healthBreedingStore.js";
import {
    completeKeeperTaskInStore,
    getAdminInventoryAlertsFeed,
    getAdminKeeperTasksFeed,
    getFacilityInventoryPayload,
    getKeeperAssignedAnimals,
    getKeeperBreedingPreparations,
    getKeeperEnclosures,
    getKeeperProfile,
    getKeeperTasksSnapshot,
    recordKeeperEnclosureCondition,
    recordKeeperInventoryUsage,
    reportKeeperEnclosureMaintenance,
    submitKeeperAnimalObservation,
    submitKeeperBreedingConcern,
    toggleKeeperBreedingChecklistItem,
} from "./keeperStore.js";

function requireAdminRole(
    req: express.Request,
    res: express.Response,
    next: express.NextFunction,
) {
    const roleHeader = req.header("x-feronia-role");
    if (roleHeader && roleHeader.trim().toLowerCase() !== "admin") {
        return res.status(403).json({
            ok: false,
            error: "Forbidden: Only authorized Admin users can perform this action.",
        });
    }
    return next();
}

function requireKeeperRole(
    req: express.Request,
    res: express.Response,
    next: express.NextFunction,
) {
    const roleHeader = (req.header("x-feronia-role") || "").trim().toLowerCase();
    if (roleHeader && roleHeader !== "keeper" && roleHeader !== "admin") {
        return res.status(403).json({
            ok: false,
            error: "Forbidden: Keeper or Admin role is required for this endpoint.",
        });
    }
    return next();
}

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

// Strict server-side RBAC boundary: Keepers may only mutate endpoints under /api/keeper/*
app.use("/api", (req, res, next) => {
    const roleHeader = (req.header("x-feronia-role") || "").trim().toLowerCase();
    const isMutation = ["POST", "PUT", "PATCH", "DELETE"].includes(req.method.toUpperCase());
    if (roleHeader === "keeper" && isMutation && !req.path.startsWith("/keeper")) {
        return res.status(403).json({
            ok: false,
            error: "Forbidden: Keepers cannot modify official Admin or Veterinary records.",
        });
    }
    return next();
});

app.get("/api", (_req, res) => {
    res.json({
        message: "Backend API is running!"
    });
});

app.get("/api/health", (_req, res) => {
    res.json({
        status: "ok",
        message: "Backend API is running!"
    });
});

// Veterinary Portal APIs
app.get("/api/animals", (_req, res) => {
    res.json(vetStore.animals);
});

app.get("/api/vet/observations", (_req, res) => {
    res.json(vetStore.observationReports);
});

app.patch("/api/vet/observations/:id/review", (req, res) => {
    const obs = vetStore.observationReports.find((o) => o.id === req.params.id);
    if (!obs) {
        return res.status(404).json({ error: "Observation report not found" });
    }
    obs.status = "Reviewed";
    obs.isNew = false;
    return res.json(obs);
});

app.get("/api/vet/cases", (_req, res) => {
    res.json(vetStore.medicalCases);
});

app.get("/api/vet/examinations", (_req, res) => {
    res.json(vetStore.examinations);
});

app.patch("/api/vet/examinations/:id", (req, res) => {
    const exam = vetStore.examinations.find((e) => e.id === req.params.id);
    if (!exam) {
        return res.status(404).json({ error: "Examination not found" });
    }
    const allowed = [
        "status",
        "findingStatus",
        "vitals",
        "clinicalNotes",
        "scheduledDate",
        "scheduledTime",
    ] as const;
    for (const key of allowed) {
        if (req.body && req.body[key] !== undefined) {
            (exam as unknown as Record<string, unknown>)[key] = req.body[key];
        }
    }
    return res.json(exam);
});

app.post("/api/vet/examinations/complete", (req, res) => {
    const payload = req.body as CompleteSteppedExaminationPayload | undefined;
    if (
        !payload ||
        !payload.submissionId ||
        !payload.animalId ||
        !payload.physicalFindings?.generalAppearance ||
        !payload.assessment?.overallAssessment ||
        !payload.assessment?.findingsSummary?.trim()
    ) {
        return res.status(400).json({
            ok: false,
            error: "Required examination fields (general appearance, overall assessment, and clinical findings summary) must be provided.",
        });
    }

    const result = completeSteppedExaminationInStore(payload);
    if (!result.ok) {
        return res.status(404).json(result);
    }
    return res.json(result);
});

app.get("/api/vet/treatments", (_req, res) => {
    res.json(vetStore.treatments);
});

app.patch("/api/vet/treatments/:id", (req, res) => {
    const payload = req.body as UpdateTreatmentPlanPayload | undefined;
    if (
        !payload ||
        !payload.medicationName?.trim() ||
        !payload.dosage?.trim() ||
        !payload.frequency?.trim() ||
        !payload.instructionsForKeeper?.trim()
    ) {
        return res.status(400).json({
            ok: false,
            error: "Medication, dosage, frequency, and keeper instructions are required.",
        });
    }
    const result = updateTreatmentPlanInStore(req.params.id, payload);
    if (!result.ok) {
        return res.status(404).json(result);
    }
    return res.json(result);
});

app.post("/api/vet/treatments/:id/updates", (req, res) => {
    const payload = req.body as AddTreatmentUpdatePayload | undefined;
    if (!payload) {
        return res.status(400).json({ ok: false, error: "Invalid update payload." });
    }
    const result = addTreatmentUpdateInStore(req.params.id, payload);
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    return res.json(result);
});

app.post("/api/vet/treatments/:id/complete", (req, res) => {
    const payload = (req.body as CompleteTreatmentPayload | undefined) ?? {};
    const result = completeTreatmentInStore(req.params.id, payload);
    if (!result.ok) {
        return res.status(404).json(result);
    }
    return res.json(result);
});

app.get("/api/vet/follow-ups", (_req, res) => {
    res.json(vetStore.followUps);
});

app.patch("/api/vet/follow-ups/:id", (req, res) => {
    const fu = vetStore.followUps.find((f) => f.id === req.params.id);
    if (!fu) {
        return res.status(404).json({ error: "Follow-up not found" });
    }
    if (req.body?.dueDate !== undefined) fu.dueDate = req.body.dueDate;
    if (req.body?.dueTime !== undefined) fu.dueTime = req.body.dueTime;
    if (req.body?.status !== undefined) fu.status = req.body.status;
    if (req.body?.notes !== undefined) fu.notes = req.body.notes;
    return res.json(fu);
});

app.get("/api/vet/reschedule-requests", (_req, res) => {
    res.json(vetStore.rescheduleRequests);
});

app.post("/api/vet/examinations/:id/reschedule-request", (req, res) => {
    const body = req.body as { requestedDate?: string; requestedTime?: string; reason?: string } | undefined;
    const result = createRescheduleRequestInStore({
        targetType: "checkup",
        targetId: req.params.id,
        requestedDate: body?.requestedDate ?? "",
        requestedTime: body?.requestedTime ?? "",
        reason: body?.reason ?? "",
    });
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    return res.json(result);
});

app.post("/api/vet/follow-ups/:id/reschedule-request", (req, res) => {
    const body = req.body as { requestedDate?: string; requestedTime?: string; reason?: string } | undefined;
    const result = createRescheduleRequestInStore({
        targetType: "follow-up",
        targetId: req.params.id,
        requestedDate: body?.requestedDate ?? "",
        requestedTime: body?.requestedTime ?? "",
        reason: body?.reason ?? "",
    });
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    return res.json(result);
});

app.post("/api/admin/reschedule-requests/:id/approve", (req, res) => {
    const payload = (req.body as ApproveRescheduleRequestPayload | undefined) ?? {};
    const result = approveRescheduleRequestInStore(req.params.id, payload);
    if (!result.ok) {
        return res.status(404).json(result);
    }
    if (result.examination) {
        syncRescheduledExamInHealthStore({
            examinationId: result.examination.id,
            newDate: result.examination.scheduledDate,
            newTime: result.examination.scheduledTime,
        });
    }
    return res.json(result);
});

app.get("/api/vet/follow-up-requests", (_req, res) => {
    res.json(vetStore.followUpRequests);
});

app.post("/api/vet/follow-up-requests", (req, res) => {
    const payload = req.body as CreateFollowUpRequestPayload | undefined;
    if (!payload) {
        return res.status(400).json({ ok: false, error: "Invalid follow-up request payload." });
    }
    const result = createFollowUpRequestInStore(payload);
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    return res.json(result);
});

app.post("/api/admin/follow-up-requests/:id/schedule", (req, res) => {
    const body = req.body as (ScheduleFollowUpRequestPayload & { scheduledDate?: string; scheduledTime?: string }) | undefined;
    if (!body) {
        return res.status(400).json({ ok: false, error: "Invalid schedule payload." });
    }
    const dueDate = body.dueDate?.trim() || body.scheduledDate?.trim() || "";
    const dueTime = body.dueTime?.trim() || body.scheduledTime?.trim() || "";
    const result = scheduleFollowUpRequestInStore(req.params.id, {
        dueDate,
        dueTime,
        scheduledBy: body.scheduledBy,
    });
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    syncFollowUpRequestInHealthStore({
        animalId: result.request.animalId,
        scheduledDate: dueDate,
        scheduledTime: dueTime,
        reason: result.request.reason,
        caseId: result.request.caseId,
    });
    return res.json(result);
});

app.get("/api/vet/drafts/:draftKey", (req, res) => {
    const draft = vetStore.drafts[req.params.draftKey] ?? null;
    res.json({ draft });
});

app.put("/api/vet/drafts/:draftKey", (req, res) => {
    vetStore.drafts[req.params.draftKey] = req.body;
    res.json({ ok: true });
});

app.delete("/api/vet/drafts/:draftKey", (req, res) => {
    delete vetStore.drafts[req.params.draftKey];
    res.json({ ok: true });
});

// Facility Management APIs
app.get("/api/facilities", (_req, res) => {
    res.json(getEnrichedFacilities());
});

app.post("/api/facilities", requireAdminRole, (req, res) => {
    const body = req.body as {
        name?: string;
        shortDescription?: string;
        address?: string;
        image?: string;
        status?: FacilityStatus;
    } | undefined;
    if (!body?.name?.trim()) {
        return res.status(400).json({ ok: false, error: "Facility name is required." });
    }
    const created = createFacilityInStore({
        name: body.name,
        shortDescription: body.shortDescription ?? "Wildlife Facility",
        address: body.address,
        image: body.image,
        status: body.status,
    });
    const enriched = getEnrichedFacilities().find((f) => f.id === created.id);
    return res.status(201).json({ ok: true, facility: enriched ?? created });
});

app.patch("/api/facilities/:id", requireAdminRole, (req, res) => {
    const body = req.body as {
        name?: string;
        shortDescription?: string;
        address?: string;
        image?: string;
        status?: FacilityStatus;
    } | undefined;
    if (!body) {
        return res.status(400).json({ ok: false, error: "Invalid facility payload." });
    }
    const updated = updateFacilityInStore(String(req.params.id), body);
    if (!updated) {
        return res.status(404).json({ ok: false, error: "Facility not found." });
    }
    const enriched = getEnrichedFacilities().find((f) => f.id === updated.id);
    return res.json({ ok: true, facility: enriched ?? updated });
});

app.get("/api/facilities/animals", (_req, res) => {
    res.json(facilityStore.facilityAnimals);
});

app.get("/api/facilities/:id/enclosures", (req, res) => {
    const facilityId = String(req.params.id);
    const fac = facilityStore.facilities.find((f) => f.id === facilityId);
    if (!fac) {
        return res.status(404).json({ error: "Facility not found." });
    }
    return res.json(getEnrichedEnclosures(facilityId));
});

app.get("/api/enclosures", (req, res) => {
    const facilityId = typeof req.query.facilityId === "string" ? req.query.facilityId : undefined;
    res.json(getEnrichedEnclosures(facilityId));
});

app.post("/api/enclosures", requireAdminRole, (req, res) => {
    const body = req.body as {
        id?: string;
        facilityId?: string;
        name?: string;
        enclosureType?: EnclosureType;
        compatibleSpecies?: string[];
        capacity?: number;
        environmentalRequirements?: string;
        image?: string;
    } | undefined;
    if (!body?.facilityId || !body.name?.trim()) {
        return res.status(400).json({ ok: false, error: "Facility and enclosure name are required." });
    }
    const result = createEnclosureInStore({
        id: body.id,
        facilityId: body.facilityId,
        name: body.name,
        enclosureType: body.enclosureType ?? "Terrestrial",
        compatibleSpecies: Array.isArray(body.compatibleSpecies) ? body.compatibleSpecies : [],
        capacity: Number(body.capacity ?? 4),
        environmentalRequirements: body.environmentalRequirements ?? "",
        image: body.image,
    });
    if (!result.ok) {
        return res.status(400).json(result);
    }
    return res.status(201).json(result);
});

app.patch("/api/enclosures/:id", requireAdminRole, (req, res) => {
    const body = req.body as {
        name?: string;
        enclosureType?: EnclosureType;
        compatibleSpecies?: string[];
        capacity?: number;
        environmentalRequirements?: string;
        operationalStatus?: EnclosureOperationalStatus;
        condition?: EnclosureCondition;
        image?: string;
    } | undefined;
    if (!body) {
        return res.status(400).json({ ok: false, error: "Invalid update payload." });
    }
    const result = updateEnclosureInStore(String(req.params.id), body);
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    return res.json(result);
});

app.patch("/api/enclosures/:id/status", requireAdminRole, (req, res) => {
    const body = req.body as {
        condition?: EnclosureCondition;
        operationalStatus?: EnclosureOperationalStatus;
        notes?: string;
        inspectedBy?: string;
    } | undefined;
    if (!body?.condition) {
        return res.status(400).json({ ok: false, error: "Enclosure condition is required." });
    }
    const result = updateEnclosureConditionInStore(String(req.params.id), {
        condition: body.condition,
        operationalStatus: body.operationalStatus,
        notes: body.notes,
        inspectedBy: body.inspectedBy,
    });
    if (!result.ok) {
        return res.status(404).json(result);
    }
    return res.json(result);
});

app.get("/api/enclosures/:id/inspections", (req, res) => {
    const enclosureId = String(req.params.id);
    const records = facilityStore.inspections.filter((i) => i.enclosureId === enclosureId);
    res.json(records);
});

app.post("/api/enclosures/:id/inspections", requireAdminRole, (req, res) => {
    const body = req.body as {
        condition?: EnclosureCondition;
        findings?: string;
        actionTaken?: string;
        inspectedBy?: string;
        nextInspectionDate?: string;
    } | undefined;
    const enclosureId = String(req.params.id);
    const enc = facilityStore.enclosures.find((e) => e.id === enclosureId);
    if (!enc) {
        return res.status(404).json({ ok: false, error: "Enclosure not found." });
    }
    if (!body?.findings?.trim()) {
        return res.status(400).json({ ok: false, error: "Inspection findings are required." });
    }
    const today = new Date().toISOString().slice(0, 10);
    const record = {
        id: `INS-${100 + facilityStore.inspections.length + 1}`,
        enclosureId: enc.id,
        inspectionDate: today,
        condition: body.condition ?? enc.condition,
        findings: body.findings.trim(),
        actionTaken: body.actionTaken?.trim() || "Logged for monitoring.",
        inspectedBy: body.inspectedBy?.trim() || "Facility Admin",
        nextInspectionDate: body.nextInspectionDate || enc.nextInspectionDate,
    };
    enc.condition = record.condition;
    enc.lastInspectionDate = record.inspectionDate;
    if (record.nextInspectionDate) {
        enc.nextInspectionDate = record.nextInspectionDate;
    }
    facilityStore.inspections.unshift(record);
    return res.status(201).json({ ok: true, inspection: record });
});

app.post("/api/enclosures/:id/assign", requireAdminRole, (req, res) => {
    const body = req.body as { animalIds?: string[] } | undefined;
    if (!body || !Array.isArray(body.animalIds)) {
        return res.status(400).json({ ok: false, error: "animalIds array is required." });
    }
    const result = assignAnimalsToEnclosureInStore(String(req.params.id), body.animalIds);
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    return res.json(result);
});

app.post("/api/enclosures/:id/unassign", requireAdminRole, (req, res) => {
    const body = req.body as { animalId?: string } | undefined;
    if (!body?.animalId) {
        return res.status(400).json({ ok: false, error: "animalId is required." });
    }
    const result = unassignAnimalFromEnclosureInStore(String(req.params.id), body.animalId);
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    return res.json(result);
});

app.get("/api/animals/movements", (_req, res) => {
    res.json(facilityStore.movementHistory);
});

app.post("/api/animals/move", requireAdminRole, (req, res) => {
    const body = req.body as {
        animalId?: string;
        animalIds?: string[];
        destinationEnclosureId?: string;
        reason?: string;
        movedBy?: string;
    } | undefined;
    if (!body?.destinationEnclosureId) {
        return res.status(400).json({
            ok: false,
            error: "destinationEnclosureId is required.",
        });
    }
    if (Array.isArray(body.animalIds) && body.animalIds.length > 0) {
        const result = moveAnimalsBetweenEnclosuresInStore({
            animalIds: body.animalIds,
            destinationEnclosureId: body.destinationEnclosureId,
            reason: body.reason,
            movedBy: body.movedBy,
        });
        if (!result.ok) {
            const status = result.error.includes("not found") ? 404 : 400;
            return res.status(status).json(result);
        }
        return res.json(result);
    }
    if (!body.animalId) {
        return res.status(400).json({
            ok: false,
            error: "animalId or animalIds and destinationEnclosureId are required.",
        });
    }
    const result = moveAnimalBetweenEnclosuresInStore({
        animalId: body.animalId,
        destinationEnclosureId: body.destinationEnclosureId,
        reason: body.reason,
        movedBy: body.movedBy,
    });
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    return res.json(result);
});

// Species Database, Inventory Catalog & Admin Animals Registry APIs
app.get("/api/inventory", (req, res) => {
    const cat = req.query.category;
    const category = cat === "Feed" || cat === "Supplement" ? cat : undefined;
    res.json(getInventoryRecords(category));
});

app.get("/api/species", (_req, res) => {
    res.json(animalStore.species);
});

app.post("/api/species", requireAdminRole, (req, res) => {
    const body = req.body as {
        commonName?: string;
        scientificName?: string;
        taxonGroup?: "Reptile" | "Avian" | "Mammal" | "Amphibian";
        idPrefix?: string;
        defaultImage?: string;
        careTemplate?: Partial<SpeciesCareTemplate>;
    } | undefined;
    const result = addSpeciesInStore({
        commonName: body?.commonName ?? "",
        scientificName: body?.scientificName ?? "",
        taxonGroup: body?.taxonGroup,
        idPrefix: body?.idPrefix,
        defaultImage: body?.defaultImage,
        careTemplate: body?.careTemplate,
    });
    if (!result.ok) {
        return res.status(400).json(result);
    }
    return res.status(201).json(result);
});

app.patch("/api/species/:id/care-template", requireAdminRole, (req, res) => {
    const body = req.body as {
        taxonGroup?: "Reptile" | "Avian" | "Mammal" | "Amphibian";
        defaultImage?: string;
        bannerImage?: string;
        careTemplate?: Partial<SpeciesCareTemplate>;
    } | undefined;
    if (!body) {
        return res.status(400).json({ ok: false, error: "Invalid care template payload." });
    }
    const result = updateSpeciesCareTemplateInStore(String(req.params.id), {
        taxonGroup: body.taxonGroup,
        defaultImage: body.defaultImage,
        bannerImage: body.bannerImage,
        careTemplate: body.careTemplate,
    });
    if (!result.ok) {
        return res.status(404).json(result);
    }
    return res.json(result);
});

app.get("/api/admin/animals", (_req, res) => {
    res.json(getAdminAnimals());
});

app.post("/api/admin/animals/batch", requireAdminRole, (req, res) => {
    const payload = req.body as BatchRegisterAnimalsPayload | undefined;
    if (!payload) {
        return res.status(400).json({ ok: false, error: "Invalid registration payload." });
    }
    const result = registerAnimalBatchInStore(payload);
    if (!result.ok) {
        return res.status(400).json(result);
    }
    return res.status(201).json(result);
});

app.get("/api/admin/animals/:id", (req, res) => {
    const animalId = String(req.params.id);
    const animal = getAdminAnimalById(animalId);
    if (!animal) {
        return res.status(404).json({ ok: false, error: "Animal record not found." });
    }
    const movements = facilityStore.movementHistory.filter((m) => m.animalId === animalId);
    return res.json({ animal, movements });
});

app.patch("/api/admin/animals/:id", requireAdminRole, (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body) {
        return res.status(400).json({ ok: false, error: "Invalid animal update payload." });
    }
    const result = updateAdminAnimalInStore(String(req.params.id), {
        name: typeof body.name === "string" ? body.name : undefined,
        morph: typeof body.morph === "string" ? body.morph : undefined,
        sex: body.sex === "Male" || body.sex === "Female" || body.sex === "Unknown" ? body.sex : undefined,
        weightKg:
            body.weightKg === null
                ? null
                : typeof body.weightKg === "number"
                  ? body.weightKg
                  : undefined,
        lengthCm:
            body.lengthCm === null
                ? null
                : typeof body.lengthCm === "number"
                  ? body.lengthCm
                  : undefined,
        birthDate: typeof body.birthDate === "string" ? body.birthDate : undefined,
        acquisitionDate: typeof body.acquisitionDate === "string" ? body.acquisitionDate : undefined,
        source: typeof body.source === "string" ? body.source : undefined,
        image: typeof body.image === "string" ? body.image : undefined,
        notes: typeof body.notes === "string" ? body.notes : undefined,
        archived: typeof body.archived === "boolean" ? body.archived : undefined,
    });
    if (!result.ok) {
        return res.status(404).json(result);
    }
    return res.json(result);
});

// Admin Health & Breeding APIs
app.get("/api/admin/health-breeding", (_req, res) => {
    res.json(getHealthBreedingPayload());
});

app.post("/api/admin/health-breeding/schedules", requireAdminRole, (req, res) => {
    const body = req.body as CreateVetSchedulePayload | undefined;
    if (!body) {
        return res.status(400).json({ ok: false, error: "Invalid schedule payload." });
    }
    const result = createVetScheduleInStore(body);
    if (!result.ok) {
        return res.status(400).json(result);
    }
    return res.status(201).json(result);
});

app.patch("/api/admin/health-breeding/schedules/:id", requireAdminRole, (req, res) => {
    const body = req.body as {
        scheduledDate?: string;
        scheduledTime?: string;
        remarks?: string;
        statusOverride?: "Active" | "Completed" | "Cancelled";
    } | undefined;
    if (!body) {
        return res.status(400).json({ ok: false, error: "Invalid update payload." });
    }
    const result = updateVetScheduleInStore(String(req.params.id), body);
    if (!result.ok) {
        return res.status(404).json(result);
    }
    return res.json(result);
});

app.post("/api/admin/health-breeding/breeding", requireAdminRole, (req, res) => {
    const body = req.body as {
        species?: string;
        femaleId?: string;
        maleId?: string;
        enclosureId?: string;
        summary?: string;
    } | undefined;
    if (!body) {
        return res.status(400).json({ ok: false, error: "Invalid breeding pair payload." });
    }
    const result = createBreedingPairInStore({
        species: body.species ?? "",
        femaleId: body.femaleId ?? "",
        maleId: body.maleId ?? "",
        enclosureId: body.enclosureId ?? "",
        summary: body.summary,
    });
    if (!result.ok) {
        return res.status(400).json(result);
    }
    return res.status(201).json(result);
});

app.patch("/api/admin/health-breeding/breeding/:id", requireAdminRole, (req, res) => {
    const body = req.body as {
        stage?: BreedingPairRecord["stage"];
        status?: BreedingPairRecord["status"];
        targetDate?: string;
        summary?: string;
    } | undefined;
    if (!body) {
        return res.status(400).json({ ok: false, error: "Invalid breeding pair update." });
    }
    const result = updateBreedingPairInStore(String(req.params.id), body);
    if (!result.ok) {
        return res.status(404).json(result);
    }
    return res.json(result);
});

app.post("/api/admin/health-breeding/breeding/:id/readiness", requireAdminRole, (req, res) => {
    const body = req.body as {
        criteria?: Array<{
            key: ReadinessCriterionKey;
            state: ReadinessCriterionState;
            detail?: string;
        }>;
        assessedBy?: string;
    } | undefined;
    if (!body || !Array.isArray(body.criteria)) {
        return res.status(400).json({ ok: false, error: "Readiness criteria array is required." });
    }
    const result = assessPairReadinessInStore(String(req.params.id), {
        criteria: body.criteria,
        assessedBy: body.assessedBy,
    });
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    return res.json(result);
});

app.post("/api/admin/health-breeding/cycles", requireAdminRole, (req, res) => {
    const body = req.body as {
        pairId?: string;
        cycleName?: string;
        breedingDate?: string;
        observations?: string;
    } | undefined;
    if (!body) {
        return res.status(400).json({ ok: false, error: "Invalid breeding cycle payload." });
    }
    const result = startBreedingCycleInStore({
        pairId: body.pairId ?? "",
        cycleName: body.cycleName ?? "",
        breedingDate: body.breedingDate ?? "",
        observations: body.observations,
    });
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    return res.status(201).json(result);
});

app.patch("/api/admin/health-breeding/cycles/:id", requireAdminRole, (req, res) => {
    const body = req.body as {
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
    } | undefined;
    if (!body) {
        return res.status(400).json({ ok: false, error: "Invalid breeding cycle update payload." });
    }
    const result = updateBreedingCycleInStore(String(req.params.id), body);
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    return res.json(result);
});

app.post("/api/admin/health-breeding/cycles/:id/complete", requireAdminRole, (req, res) => {
    const result = completeBreedingCycleInStore(String(req.params.id));
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    return res.json(result);
});

app.post("/api/admin/health-breeding/cycles/:id/hatchlings", requireAdminRole, (req, res) => {
    const body = req.body as {
        hatchDate?: string;
        enclosureId?: string | null;
        entries?: Array<{
            name?: string;
            sex?: "Male" | "Female" | "Unknown";
            morph?: string;
            weightKg?: number | null;
            lengthCm?: number | null;
        }>;
    } | undefined;
    if (!body || !Array.isArray(body.entries)) {
        return res.status(400).json({ ok: false, error: "Hatchling entries array is required." });
    }
    const result = registerCycleHatchlingsInStore(String(req.params.id), {
        hatchDate: body.hatchDate,
        enclosureId: body.enclosureId,
        entries: body.entries,
    });
    if (!result.ok) {
        const status = result.error.includes("not found") ? 404 : 400;
        return res.status(status).json(result);
    }
    return res.status(201).json(result);
});

// Keeper Portal APIs (RBAC-scoped to Keeper assigned enclosures & permitted workflows)
app.get("/api/keeper/profile", requireKeeperRole, (_req, res) => {
    res.json(getKeeperProfile());
});

app.get("/api/keeper/tasks", requireKeeperRole, (_req, res) => {
    res.json(getKeeperTasksSnapshot());
});

app.post("/api/keeper/tasks/complete", requireKeeperRole, (req, res) => {
    const body = req.body as { taskKey?: string; completedBy?: string } | undefined;
    if (!body?.taskKey?.trim()) {
        return res.status(400).json({ ok: false, error: "taskKey is required." });
    }
    const completedBy = body.completedBy || req.header("x-feronia-user") || undefined;
    const result = completeKeeperTaskInStore({
        taskKey: body.taskKey.trim(),
        completedBy,
    });
    if (!result.ok) {
        return res.status(result.statusCode || 400).json(result);
    }
    return res.json(result);
});

app.get("/api/keeper/breeding-preparations", requireKeeperRole, (_req, res) => {
    res.json(getKeeperBreedingPreparations());
});

app.patch("/api/keeper/breeding-preparations/:pairId/checklist/:itemId", requireKeeperRole, (req, res) => {
    const body = req.body as { completed?: boolean; completedBy?: string } | undefined;
    if (typeof body?.completed !== "boolean") {
        return res.status(400).json({ ok: false, error: "completed boolean is required." });
    }
    const result = toggleKeeperBreedingChecklistItem({
        pairId: String(req.params.pairId),
        itemId: String(req.params.itemId),
        completed: body.completed,
        completedBy: body.completedBy || req.header("x-feronia-user") || undefined,
    });
    if (!result.ok) {
        return res.status(result.statusCode || 400).json(result);
    }
    return res.json(result);
});

app.post("/api/keeper/breeding-preparations/:pairId/observations", requireKeeperRole, (req, res) => {
    const body = req.body as {
        concern?: string;
        priority?: "High" | "Medium" | "Normal";
        reportedBy?: string;
    } | undefined;
    if (!body?.concern?.trim()) {
        return res.status(400).json({ ok: false, error: "Observation concern text is required." });
    }
    const result = submitKeeperBreedingConcern({
        pairId: String(req.params.pairId),
        concern: body.concern,
        priority: body.priority,
        reportedBy: body.reportedBy || req.header("x-feronia-user") || undefined,
    });
    if (!result.ok) {
        return res.status(result.statusCode || 400).json(result);
    }
    return res.status(201).json(result);
});

app.get("/api/keeper/enclosures", requireKeeperRole, (_req, res) => {
    res.json(getKeeperEnclosures());
});

app.post("/api/keeper/enclosures/:id/conditions", requireKeeperRole, (req, res) => {
    const body = req.body as {
        temperatureC?: number;
        humidityPct?: number;
        notes?: string;
        recordedBy?: string;
    } | undefined;
    const temperatureC = Number(body?.temperatureC);
    const humidityPct = Number(body?.humidityPct);
    const result = recordKeeperEnclosureCondition({
        enclosureId: String(req.params.id),
        temperatureC,
        humidityPct,
        notes: body?.notes,
        recordedBy: body?.recordedBy || req.header("x-feronia-user") || undefined,
    });
    if (!result.ok) {
        return res.status(result.statusCode || 400).json(result);
    }
    return res.status(201).json(result);
});

app.post("/api/keeper/enclosures/:id/maintenance", requireKeeperRole, (req, res) => {
    const body = req.body as { issue?: string; reportedBy?: string } | undefined;
    if (!body?.issue?.trim()) {
        return res.status(400).json({ ok: false, error: "Maintenance concern description is required." });
    }
    const result = reportKeeperEnclosureMaintenance({
        enclosureId: String(req.params.id),
        issue: body.issue,
        reportedBy: body.reportedBy || req.header("x-feronia-user") || undefined,
    });
    if (!result.ok) {
        return res.status(result.statusCode || 400).json(result);
    }
    return res.status(201).json(result);
});

app.get("/api/keeper/inventory", requireKeeperRole, (_req, res) => {
    res.json(getFacilityInventoryPayload());
});

app.post("/api/keeper/inventory/:id/usage", requireKeeperRole, (req, res) => {
    const body = req.body as {
        quantityUsed?: number;
        enclosureId?: string | null;
        notes?: string;
        usedBy?: string;
    } | undefined;
    const quantityUsed = Number(body?.quantityUsed);
    const result = recordKeeperInventoryUsage({
        itemId: String(req.params.id),
        quantityUsed,
        enclosureId: body?.enclosureId ?? null,
        notes: body?.notes,
        usedBy: body?.usedBy || req.header("x-feronia-user") || undefined,
    });
    if (!result.ok) {
        return res.status(result.statusCode || 400).json(result);
    }
    return res.status(201).json(result);
});

app.get("/api/keeper/animals", requireKeeperRole, (_req, res) => {
    res.json(getKeeperAssignedAnimals());
});

app.post("/api/keeper/observations", requireKeeperRole, (req, res) => {
    const body = req.body as {
        animalId?: string;
        concern?: string;
        priority?: "High" | "Medium" | "Normal";
        reportedBy?: string;
    } | undefined;
    if (!body?.animalId?.trim() || !body?.concern?.trim()) {
        return res.status(400).json({
            ok: false,
            error: "animalId and observation concern are required.",
        });
    }
    const result = submitKeeperAnimalObservation({
        animalId: body.animalId.trim(),
        concern: body.concern,
        priority: body.priority,
        reportedBy: body.reportedBy || req.header("x-feronia-user") || undefined,
    });
    if (!result.ok) {
        return res.status(result.statusCode || 400).json(result);
    }
    return res.status(201).json(result);
});

// Live Admin Monitoring feeds synced directly with Keeper activity
app.get("/api/admin/keeper-tasks", (_req, res) => {
    res.json(getAdminKeeperTasksFeed());
});

app.get("/api/admin/inventory", (_req, res) => {
    res.json({
        ...getFacilityInventoryPayload(),
        alerts: getAdminInventoryAlertsFeed(),
    });
});

app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found" });
});

const frontendDistPath = path.resolve(__dirname, "../../frontend/dist");
app.use(
    express.static(frontendDistPath, {
        setHeaders: (res, filePath) => {
            if (filePath.endsWith("index.html")) {
                res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
            }
        },
    })
);

app.use((_req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.sendFile(path.join(frontendDistPath, "index.html"));
});

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
});
