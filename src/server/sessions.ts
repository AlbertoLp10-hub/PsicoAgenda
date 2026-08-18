import "server-only";
import type { Modality } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import type { SessionUser } from "@/lib/auth";
import { assertCan } from "@/lib/permissions";
import { decrypt, decryptOptional, encrypt, encryptOptional } from "@/lib/crypto";
import { DEFAULT_OFFSETS, scheduleAppointmentReminders } from "@/lib/reminders";

export type NewSessionInput = {
  patientId: string;
  appointmentId?: string | null;
  date: Date;
  sessionNumber?: number | null;
  topic: string;
  whatWasWorked?: string | null;
  intervention?: string | null;
  patientResponse?: string | null;
  homework?: string | null;
  whereItStopped?: string | null;
  pendingNext?: string | null;
  observations?: string | null;
  nextAppointment?: {
    startsAt: Date;
    durationMin: number;
    modality: Modality;
    location: string | null;
    reminderOffsets: number[];
  } | null;
};

/**
 * Guarda la sesión, registra los pendientes, programa la próxima consulta en la
 * agenda y activa sus recordatorios, todo en una sola transacción.
 */
export async function createSession(user: SessionUser, input: NewSessionInput): Promise<string> {
  assertCan(user, "session.write");

  const patient = await prisma.patient.findFirst({
    where: { id: input.patientId, clinicId: user.clinicId, deletedAt: null },
    select: { id: true },
  });
  if (!patient) throw new Error("El paciente no existe.");

  const sessionId = await prisma.$transaction(async (tx) => {
    const last = await tx.clinicalSession.findFirst({
      where: { patientId: input.patientId },
      orderBy: { sessionNumber: "desc" },
      select: { sessionNumber: true },
    });
    const sessionNumber = input.sessionNumber ?? (last?.sessionNumber ?? 0) + 1;

    let nextAppointmentId: string | null = null;
    if (input.nextAppointment) {
      const appointment = await tx.appointment.create({
        data: {
          clinicId: user.clinicId,
          professionalId: user.id,
          patientId: input.patientId,
          type: "consulta_individual",
          startsAt: input.nextAppointment.startsAt,
          durationMin: input.nextAppointment.durationMin,
          modality: input.nextAppointment.modality,
          location: input.nextAppointment.location,
          status: "pendiente",
        },
      });
      nextAppointmentId = appointment.id;

      await scheduleAppointmentReminders(tx, {
        clinicId: user.clinicId,
        appointmentId: appointment.id,
        startsAt: input.nextAppointment.startsAt,
        offsets: input.nextAppointment.reminderOffsets.length
          ? input.nextAppointment.reminderOffsets
          : DEFAULT_OFFSETS,
      });
    }

    const session = await tx.clinicalSession.create({
      data: {
        clinicId: user.clinicId,
        patientId: input.patientId,
        appointmentId: input.appointmentId ?? null,
        professionalId: user.id,
        sessionNumber,
        date: input.date,
        topic: encrypt(input.topic),
        whatWasWorked: encryptOptional(input.whatWasWorked),
        intervention: encryptOptional(input.intervention),
        patientResponse: encryptOptional(input.patientResponse),
        homework: encryptOptional(input.homework),
        whereItStopped: encryptOptional(input.whereItStopped),
        pendingNext: encryptOptional(input.pendingNext),
        observations: encryptOptional(input.observations),
        nextAppointmentId,
      },
    });

    if (input.appointmentId) {
      await tx.appointment.updateMany({
        where: { id: input.appointmentId, clinicId: user.clinicId },
        data: { status: "realizada" },
      });
    }

    const tasks = [
      input.pendingNext
        ? { title: encrypt(input.pendingNext), owner: "psicologo" as const }
        : null,
      input.homework ? { title: encrypt(input.homework), owner: "paciente" as const } : null,
    ].filter((task): task is { title: string; owner: "psicologo" | "paciente" } => task !== null);

    if (tasks.length > 0) {
      await tx.task.createMany({
        data: tasks.map((task) => ({
          clinicId: user.clinicId,
          patientId: input.patientId,
          sessionId: session.id,
          title: task.title,
          owner: task.owner,
          dueDate: input.nextAppointment?.startsAt ?? null,
        })),
      });
    }

    return session.id;
  });

  await audit(user, {
    action: "session.create",
    entityType: "clinical_session",
    entityId: sessionId,
    patientId: input.patientId,
    metadata: { proxima_consulta: Boolean(input.nextAppointment) },
  });

  return sessionId;
}

export async function getSession(user: SessionUser, sessionId: string) {
  assertCan(user, "session.read");
  const session = await prisma.clinicalSession.findFirst({
    where: { id: sessionId, clinicId: user.clinicId, deletedAt: null },
    include: { patient: { select: { id: true, fullName: true } }, nextAppointment: true },
  });
  if (!session) return null;

  await audit(user, {
    action: "session.read",
    entityType: "clinical_session",
    entityId: session.id,
    patientId: session.patientId,
  });

  return {
    id: session.id,
    sessionNumber: session.sessionNumber,
    date: session.date,
    topic: decrypt(session.topic),
    whatWasWorked: decryptOptional(session.whatWasWorked),
    intervention: decryptOptional(session.intervention),
    patientResponse: decryptOptional(session.patientResponse),
    homework: decryptOptional(session.homework),
    whereItStopped: decryptOptional(session.whereItStopped),
    pendingNext: decryptOptional(session.pendingNext),
    observations: decryptOptional(session.observations),
    patient: { id: session.patient.id, fullName: decrypt(session.patient.fullName) },
    nextAppointment: session.nextAppointment,
  };
}

export async function listSessions(user: SessionUser, options: { patientId?: string } = {}) {
  assertCan(user, "session.read");
  const sessions = await prisma.clinicalSession.findMany({
    where: {
      clinicId: user.clinicId,
      deletedAt: null,
      ...(options.patientId ? { patientId: options.patientId } : {}),
    },
    include: { patient: { select: { id: true, fullName: true } } },
    orderBy: { date: "desc" },
    take: 100,
  });

  return sessions.map((session) => ({
    id: session.id,
    sessionNumber: session.sessionNumber,
    date: session.date,
    topic: decrypt(session.topic),
    pendingNext: decryptOptional(session.pendingNext),
    patient: { id: session.patient.id, fullName: decrypt(session.patient.fullName) },
  }));
}
