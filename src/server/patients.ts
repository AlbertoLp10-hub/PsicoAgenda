import "server-only";
import type { ClinicalFlagType, FlagValue, ParentKind, PatientStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import type { SessionUser } from "@/lib/auth";
import { assertCan } from "@/lib/permissions";
import { blindIndex, decryptOptional, decrypt, encrypt, encryptOptional, normalizeForSearch } from "@/lib/crypto";

export { CLINICAL_FLAGS } from "@/lib/clinical";

export type PatientListFilter = "todos" | "activo" | "inactivo" | "alta" | "con_proxima" | "sin_proxima";

export type PatientListItem = {
  id: string;
  code: string;
  fullName: string;
  age: number | null;
  status: PatientStatus;
  nextAppointmentAt: Date | null;
  lastSessionAt: Date | null;
};

export function ageOf(patient: { birthDate: Date | null; ageManual: number | null }): number | null {
  if (patient.ageManual !== null) return patient.ageManual;
  if (!patient.birthDate) return null;
  const diff = Date.now() - patient.birthDate.getTime();
  return Math.floor(diff / (365.25 * 24 * 3600 * 1000));
}

export async function listPatients(
  user: SessionUser,
  options: { search?: string; filter?: PatientListFilter } = {},
): Promise<PatientListItem[]> {
  assertCan(user, "patient.read");
  const now = new Date();

  const patients = await prisma.patient.findMany({
    where: {
      clinicId: user.clinicId,
      deletedAt: null,
      ...(options.filter && ["activo", "inactivo", "alta"].includes(options.filter)
        ? { status: options.filter as PatientStatus }
        : {}),
    },
    include: {
      appointments: {
        where: { startsAt: { gte: now }, deletedAt: null, status: { not: "cancelada" } },
        orderBy: { startsAt: "asc" },
        take: 1,
      },
      sessions: { where: { deletedAt: null }, orderBy: { date: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });

  let items: PatientListItem[] = patients.map((p) => ({
    id: p.id,
    code: p.code,
    fullName: decrypt(p.fullName),
    age: ageOf(p),
    status: p.status,
    nextAppointmentAt: p.appointments[0]?.startsAt ?? null,
    lastSessionAt: p.sessions[0]?.date ?? null,
  }));

  if (options.filter === "con_proxima") items = items.filter((p) => p.nextAppointmentAt);
  if (options.filter === "sin_proxima") items = items.filter((p) => !p.nextAppointmentAt);

  const search = options.search?.trim();
  if (search) {
    // Búsqueda exacta por índice ciego (teléfono / código) + coincidencia por nombre.
    const needle = normalizeForSearch(search);
    const byIndex = await prisma.patient.findMany({
      where: {
        clinicId: user.clinicId,
        deletedAt: null,
        OR: [{ phoneIdx: blindIndex(search) }, { code: search.toUpperCase() }],
      },
      select: { id: true },
    });
    const indexIds = new Set(byIndex.map((p) => p.id));
    items = items.filter(
      (p) => indexIds.has(p.id) || normalizeForSearch(p.fullName).includes(needle),
    );
  }

  return items.sort((a, b) => a.fullName.localeCompare(b.fullName, "es"));
}

export type NewPatientInput = {
  fullName: string;
  ageManual?: number | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  occupation?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  hasPartner: boolean;
  partnerName?: string | null;
  pastRelationships?: string | null;
  maritalStatus?: string | null;
  children: { name: string; age: number | null }[];
  parents: { kind: ParentKind; name: string | null; isAlive: boolean; age: number | null }[];
  hadPreviousTherapy: boolean;
  previousTherapyDetails?: string | null;
  previousDiagnoses?: string | null;
  griefNotes?: string | null;
  hadPsychiatricCare: boolean;
  psychiatricDetails?: string | null;
  pastReasons?: string | null;
  medications: { name: string; dose: string | null; frequency: string | null; notes: string | null }[];
  flags: {
    flagType: ClinicalFlagType;
    value: FlagValue;
    attemptsCount?: number | null;
    substanceType?: string | null;
    frequency?: string | null;
    observations?: string | null;
  }[];
  reasons?: string | null;
  initialGoals?: string | null;
  initialObservations?: string | null;
};

async function nextPatientCode(clinicId: string): Promise<string> {
  const count = await prisma.patient.count({ where: { clinicId } });
  return `P-${String(count + 1).padStart(4, "0")}`;
}

export async function createPatient(user: SessionUser, input: NewPatientInput): Promise<string> {
  assertCan(user, "patient.write");
  const code = await nextPatientCode(user.clinicId);

  const patient = await prisma.patient.create({
    data: {
      clinicId: user.clinicId,
      code,
      fullName: encrypt(input.fullName),
      fullNameIdx: blindIndex(input.fullName),
      ageManual: input.ageManual ?? null,
      address: encryptOptional(input.address),
      phone: encryptOptional(input.phone),
      phoneIdx: input.phone ? blindIndex(input.phone) : null,
      email: encryptOptional(input.email),
      occupation: input.occupation ?? null,
      emergencyContactName: encryptOptional(input.emergencyContactName),
      emergencyContactPhone: encryptOptional(input.emergencyContactPhone),
      createdById: user.id,
      relationship: {
        create: {
          hasPartner: input.hasPartner,
          partnerName: encryptOptional(input.partnerName),
          pastRelationships: encryptOptional(input.pastRelationships),
          maritalStatus: input.maritalStatus ?? null,
        },
      },
      psychHistory: {
        create: {
          hadPreviousTherapy: input.hadPreviousTherapy,
          previousTherapyDetails: encryptOptional(input.previousTherapyDetails),
          previousDiagnoses: encryptOptional(input.previousDiagnoses),
          griefNotes: encryptOptional(input.griefNotes),
          hadPsychiatricCare: input.hadPsychiatricCare,
          psychiatricDetails: encryptOptional(input.psychiatricDetails),
          pastReasons: encryptOptional(input.pastReasons),
        },
      },
      currentConsult: {
        create: {
          reasons: encryptOptional(input.reasons),
          initialGoals: encryptOptional(input.initialGoals),
          initialObservations: encryptOptional(input.initialObservations),
        },
      },
      children: {
        create: input.children.map((child, index) => ({
          name: encrypt(child.name),
          age: child.age,
          orderIndex: index,
        })),
      },
      parents: {
        create: input.parents.map((parent) => ({
          kind: parent.kind,
          name: encryptOptional(parent.name),
          isAlive: parent.isAlive,
          age: parent.age,
        })),
      },
      medications: {
        create: input.medications.map((med) => ({
          name: encrypt(med.name),
          dose: med.dose,
          frequency: med.frequency,
          notes: encryptOptional(med.notes),
        })),
      },
      clinicalFlags: {
        create: input.flags.map((flag) => ({
          flagType: flag.flagType,
          value: flag.value,
          attemptsCount: flag.attemptsCount ?? null,
          substanceType: flag.substanceType ?? null,
          frequency: flag.frequency ?? null,
          observations: encryptOptional(flag.observations),
        })),
      },
    },
  });

  await audit(user, {
    action: "patient.create",
    entityType: "patient",
    entityId: patient.id,
    patientId: patient.id,
  });

  return patient.id;
}

export async function getPatient(user: SessionUser, patientId: string) {
  assertCan(user, "patient.read");
  const patient = await prisma.patient.findFirst({
    where: { id: patientId, clinicId: user.clinicId, deletedAt: null },
    include: {
      relationship: true,
      psychHistory: true,
      currentConsult: true,
      children: { orderBy: { orderIndex: "asc" } },
      parents: true,
      medications: { where: { active: true } },
      clinicalFlags: true,
      sessions: { where: { deletedAt: null }, orderBy: { sessionNumber: "desc" } },
      appointments: {
        where: { deletedAt: null, status: { not: "cancelada" } },
        orderBy: { startsAt: "asc" },
      },
      tasks: { where: { status: "pendiente" } },
      documents: { where: { deletedAt: null } },
    },
  });
  if (!patient) return null;

  await audit(user, {
    action: "patient.read",
    entityType: "patient",
    entityId: patient.id,
    patientId: patient.id,
  });

  const now = new Date();
  const clinical = user.role !== "assistant";

  return {
    id: patient.id,
    code: patient.code,
    fullName: decrypt(patient.fullName),
    age: ageOf(patient),
    status: patient.status,
    address: decryptOptional(patient.address),
    phone: decryptOptional(patient.phone),
    email: decryptOptional(patient.email),
    occupation: patient.occupation,
    emergencyContactName: decryptOptional(patient.emergencyContactName),
    emergencyContactPhone: decryptOptional(patient.emergencyContactPhone),
    relationship: patient.relationship && {
      hasPartner: patient.relationship.hasPartner,
      partnerName: decryptOptional(patient.relationship.partnerName),
      pastRelationships: decryptOptional(patient.relationship.pastRelationships),
      maritalStatus: patient.relationship.maritalStatus,
    },
    children: patient.children.map((child) => ({
      id: child.id,
      name: decrypt(child.name),
      age: child.age,
    })),
    parents: patient.parents.map((parent) => ({
      id: parent.id,
      kind: parent.kind,
      name: decryptOptional(parent.name),
      isAlive: parent.isAlive,
      age: parent.age,
    })),
    psychHistory: clinical && patient.psychHistory
      ? {
          hadPreviousTherapy: patient.psychHistory.hadPreviousTherapy,
          previousTherapyDetails: decryptOptional(patient.psychHistory.previousTherapyDetails),
          previousDiagnoses: decryptOptional(patient.psychHistory.previousDiagnoses),
          griefNotes: decryptOptional(patient.psychHistory.griefNotes),
          hadPsychiatricCare: patient.psychHistory.hadPsychiatricCare,
          psychiatricDetails: decryptOptional(patient.psychHistory.psychiatricDetails),
          pastReasons: decryptOptional(patient.psychHistory.pastReasons),
        }
      : null,
    medications: clinical
      ? patient.medications.map((med) => ({
          id: med.id,
          name: decrypt(med.name),
          dose: med.dose,
          frequency: med.frequency,
          notes: decryptOptional(med.notes),
        }))
      : [],
    clinicalFlags: clinical
      ? patient.clinicalFlags.map((flag) => ({
          flagType: flag.flagType,
          value: flag.value,
          attemptsCount: flag.attemptsCount,
          substanceType: flag.substanceType,
          frequency: flag.frequency,
          observations: decryptOptional(flag.observations),
        }))
      : [],
    currentConsult: clinical && patient.currentConsult
      ? {
          reasons: decryptOptional(patient.currentConsult.reasons),
          initialGoals: decryptOptional(patient.currentConsult.initialGoals),
          initialObservations: decryptOptional(patient.currentConsult.initialObservations),
        }
      : null,
    sessions: clinical
      ? patient.sessions.map((session) => ({
          id: session.id,
          sessionNumber: session.sessionNumber,
          date: session.date,
          topic: decrypt(session.topic),
          pendingNext: decryptOptional(session.pendingNext),
        }))
      : [],
    pendingTasks: patient.tasks.map((task) => ({ id: task.id, title: decrypt(task.title) })),
    nextAppointment: patient.appointments.find((a) => a.startsAt >= now) ?? null,
    documentsCount: patient.documents.length,
  };
}

export type PatientDetail = NonNullable<Awaited<ReturnType<typeof getPatient>>>;

export async function setPatientStatus(
  user: SessionUser,
  patientId: string,
  status: PatientStatus,
): Promise<void> {
  assertCan(user, "patient.write");
  await prisma.patient.updateMany({
    where: { id: patientId, clinicId: user.clinicId },
    data: { status, archivedAt: status === "activo" ? null : new Date() },
  });
  await audit(user, {
    action: "patient.status",
    entityType: "patient",
    entityId: patientId,
    patientId,
    metadata: { status },
  });
}

export type PersonalDataUpdate = {
  fullName: string;
  ageManual: number | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  occupation: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
};

export async function updatePersonalData(
  user: SessionUser,
  patientId: string,
  input: PersonalDataUpdate,
): Promise<void> {
  assertCan(user, "patient.write");
  await prisma.patient.updateMany({
    where: { id: patientId, clinicId: user.clinicId },
    data: {
      fullName: encrypt(input.fullName),
      fullNameIdx: blindIndex(input.fullName),
      ageManual: input.ageManual,
      address: encryptOptional(input.address),
      phone: encryptOptional(input.phone),
      phoneIdx: input.phone ? blindIndex(input.phone) : null,
      email: encryptOptional(input.email),
      occupation: input.occupation,
      emergencyContactName: encryptOptional(input.emergencyContactName),
      emergencyContactPhone: encryptOptional(input.emergencyContactPhone),
    },
  });
  await audit(user, {
    action: "patient.update",
    entityType: "patient",
    entityId: patientId,
    patientId,
    metadata: { section: "datos_personales" },
  });
}

export async function updateCurrentConsult(
  user: SessionUser,
  patientId: string,
  input: { reasons: string | null; initialGoals: string | null; initialObservations: string | null },
): Promise<void> {
  assertCan(user, "clinical.write");
  await prisma.patientCurrentConsult.upsert({
    where: { patientId },
    create: {
      patientId,
      reasons: encryptOptional(input.reasons),
      initialGoals: encryptOptional(input.initialGoals),
      initialObservations: encryptOptional(input.initialObservations),
    },
    update: {
      reasons: encryptOptional(input.reasons),
      initialGoals: encryptOptional(input.initialGoals),
      initialObservations: encryptOptional(input.initialObservations),
    },
  });
  await audit(user, {
    action: "patient.update",
    entityType: "patient",
    entityId: patientId,
    patientId,
    metadata: { section: "consulta_actual" },
  });
}
