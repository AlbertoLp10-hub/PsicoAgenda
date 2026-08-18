import "server-only";
import type { AppointmentStatus, AppointmentType, Modality, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import type { SessionUser } from "@/lib/auth";
import { assertCan } from "@/lib/permissions";
import { decrypt, decryptOptional, encryptOptional } from "@/lib/crypto";
import {
  cancelAppointmentReminders,
  DEFAULT_OFFSETS,
  scheduleAppointmentReminders,
} from "@/lib/reminders";
import { addDays } from "@/lib/dates";

export const APPOINTMENT_TYPES: { value: AppointmentType; label: string }[] = [
  { value: "consulta_individual", label: "Consulta individual" },
  { value: "terapia_pareja", label: "Terapia de pareja" },
  { value: "terapia_familiar", label: "Terapia familiar" },
  { value: "evaluacion", label: "Evaluación" },
  { value: "taller", label: "Taller" },
  { value: "curso", label: "Curso" },
  { value: "videollamada", label: "Videollamada" },
  { value: "otro", label: "Otro" },
];

export const APPOINTMENT_STATUSES: { value: AppointmentStatus; label: string }[] = [
  { value: "pendiente", label: "Pendiente" },
  { value: "confirmada", label: "Confirmada" },
  { value: "realizada", label: "Realizada" },
  { value: "cancelada", label: "Cancelada" },
  { value: "no_asistio", label: "No asistió" },
];

export type AgendaEntry = {
  id: string;
  startsAt: Date;
  durationMin: number;
  type: AppointmentType;
  status: AppointmentStatus;
  modality: Modality;
  location: string | null;
  title: string;
  patientId: string | null;
  patientName: string | null;
};

function entryTitle(appointment: {
  title: string | null;
  type: AppointmentType;
  patient: { fullName: string } | null;
}): string {
  if (appointment.patient) return decrypt(appointment.patient.fullName);
  if (appointment.title) return appointment.title;
  return APPOINTMENT_TYPES.find((t) => t.value === appointment.type)?.label ?? "Actividad";
}

export async function listAppointments(
  user: SessionUser,
  range: { from: Date; to: Date },
): Promise<AgendaEntry[]> {
  assertCan(user, "agenda.read");
  const appointments = await prisma.appointment.findMany({
    where: {
      clinicId: user.clinicId,
      deletedAt: null,
      startsAt: { gte: range.from, lte: range.to },
    },
    include: { patient: { select: { id: true, fullName: true } } },
    orderBy: { startsAt: "asc" },
  });

  return appointments.map((a) => ({
    id: a.id,
    startsAt: a.startsAt,
    durationMin: a.durationMin,
    type: a.type,
    status: a.status,
    modality: a.modality,
    location: a.location,
    title: entryTitle(a),
    patientId: a.patient?.id ?? null,
    patientName: a.patient ? decrypt(a.patient.fullName) : null,
  }));
}

export type NewAppointmentInput = {
  patientId: string | null;
  type: AppointmentType;
  title?: string | null;
  startsAt: Date;
  durationMin: number;
  location?: string | null;
  modality: Modality;
  notes?: string | null;
  status?: AppointmentStatus;
  reminderOffsets: number[];
  recurrence?: { weekly: true; months: number } | null;
};

export async function createAppointment(
  user: SessionUser,
  input: NewAppointmentInput,
): Promise<string> {
  assertCan(user, "agenda.write");

  const id = await prisma.$transaction(async (tx) => {
    let recurrenceId: string | null = null;
    let occurrences: Date[] = [input.startsAt];

    if (input.recurrence) {
      const endDate = new Date(input.startsAt);
      endDate.setMonth(endDate.getMonth() + input.recurrence.months);
      const recurrence = await tx.recurrence.create({
        data: {
          clinicId: user.clinicId,
          frequency: "weekly",
          weekday: input.startsAt.getDay(),
          startDate: input.startsAt,
          endDate,
          template: {
            type: input.type,
            durationMin: input.durationMin,
            location: input.location ?? null,
            modality: input.modality,
          } as Prisma.InputJsonValue,
        },
      });
      recurrenceId = recurrence.id;
      occurrences = [];
      for (let date = new Date(input.startsAt); date <= endDate; date = addDays(date, 7)) {
        occurrences.push(new Date(date));
      }
    }

    let firstId = "";
    for (const [index, startsAt] of occurrences.entries()) {
      const appointment = await tx.appointment.create({
        data: {
          clinicId: user.clinicId,
          professionalId: user.id,
          patientId: input.patientId,
          type: input.type,
          title: input.title ?? null,
          startsAt,
          durationMin: input.durationMin,
          location: input.location ?? null,
          modality: input.modality,
          notes: encryptOptional(input.notes),
          status: input.status ?? "pendiente",
          recurrenceId,
          recurrenceIndex: recurrenceId ? index : null,
        },
      });
      if (index === 0) firstId = appointment.id;

      await scheduleAppointmentReminders(tx, {
        clinicId: user.clinicId,
        appointmentId: appointment.id,
        startsAt,
        offsets: input.reminderOffsets.length ? input.reminderOffsets : DEFAULT_OFFSETS,
      });
    }

    return firstId;
  });

  await audit(user, {
    action: "appointment.create",
    entityType: "appointment",
    entityId: id,
    patientId: input.patientId,
    metadata: { recurrente: Boolean(input.recurrence) },
  });

  return id;
}

export async function getAppointment(user: SessionUser, appointmentId: string) {
  assertCan(user, "agenda.read");
  const appointment = await prisma.appointment.findFirst({
    where: { id: appointmentId, clinicId: user.clinicId, deletedAt: null },
    include: {
      patient: {
        include: {
          sessions: { where: { deletedAt: null }, orderBy: { sessionNumber: "desc" }, take: 1 },
        },
      },
      reminders: { where: { status: { in: ["pendiente", "enviado"] } }, orderBy: { fireAt: "asc" } },
    },
  });
  if (!appointment) return null;

  const lastSession = appointment.patient?.sessions[0];

  return {
    id: appointment.id,
    startsAt: appointment.startsAt,
    durationMin: appointment.durationMin,
    type: appointment.type,
    status: appointment.status,
    modality: appointment.modality,
    location: appointment.location,
    notes: decryptOptional(appointment.notes),
    title: appointment.title,
    isRecurring: Boolean(appointment.recurrenceId),
    recurrenceId: appointment.recurrenceId,
    patient: appointment.patient
      ? {
          id: appointment.patient.id,
          fullName: decrypt(appointment.patient.fullName),
          status: appointment.patient.status,
        }
      : null,
    lastSession: lastSession
      ? {
          id: lastSession.id,
          sessionNumber: lastSession.sessionNumber,
          date: lastSession.date,
          topic: decrypt(lastSession.topic),
          pendingNext: decryptOptional(lastSession.pendingNext),
        }
      : null,
    reminders: appointment.reminders.map((r) => ({
      id: r.id,
      offsetMinutes: r.offsetMinutes,
      fireAt: r.fireAt,
      status: r.status,
    })),
  };
}

export type RecurrenceScope = "solo_esta" | "esta_y_siguientes" | "toda_la_serie";

export type UpdateAppointmentInput = {
  startsAt: Date;
  durationMin: number;
  location: string | null;
  modality: Modality;
  status: AppointmentStatus;
  notes: string | null;
  scope: RecurrenceScope;
};

export async function updateAppointment(
  user: SessionUser,
  appointmentId: string,
  input: UpdateAppointmentInput,
): Promise<void> {
  assertCan(user, "agenda.write");

  const current = await prisma.appointment.findFirst({
    where: { id: appointmentId, clinicId: user.clinicId, deletedAt: null },
  });
  if (!current) throw new Error("La cita no existe.");

  const shiftMs = input.startsAt.getTime() - current.startsAt.getTime();

  const targets =
    current.recurrenceId && input.scope !== "solo_esta"
      ? await prisma.appointment.findMany({
          where: {
            clinicId: user.clinicId,
            recurrenceId: current.recurrenceId,
            deletedAt: null,
            ...(input.scope === "esta_y_siguientes"
              ? { startsAt: { gte: current.startsAt } }
              : {}),
          },
        })
      : [current];

  await prisma.$transaction(async (tx) => {
    for (const target of targets) {
      const startsAt =
        target.id === current.id ? input.startsAt : new Date(target.startsAt.getTime() + shiftMs);

      await tx.appointment.update({
        where: { id: target.id },
        data: {
          startsAt,
          durationMin: input.durationMin,
          location: input.location,
          modality: input.modality,
          status: input.status,
          notes: encryptOptional(input.notes),
        },
      });

      if (input.status === "cancelada") {
        await cancelAppointmentReminders(tx, target.id);
      } else {
        const offsets = (
          await tx.reminder.findMany({
            where: { appointmentId: target.id },
            select: { offsetMinutes: true },
            distinct: ["offsetMinutes"],
          })
        ).map((r) => r.offsetMinutes);
        await scheduleAppointmentReminders(tx, {
          clinicId: user.clinicId,
          appointmentId: target.id,
          startsAt,
          offsets: offsets.length ? offsets : DEFAULT_OFFSETS,
        });
      }
    }
  });

  await audit(user, {
    action: "appointment.update",
    entityType: "appointment",
    entityId: appointmentId,
    patientId: current.patientId,
    metadata: { scope: input.scope, afectadas: targets.length },
  });
}

export async function cancelAppointment(
  user: SessionUser,
  appointmentId: string,
  scope: RecurrenceScope = "solo_esta",
): Promise<void> {
  assertCan(user, "agenda.write");
  const current = await prisma.appointment.findFirst({
    where: { id: appointmentId, clinicId: user.clinicId, deletedAt: null },
  });
  if (!current) throw new Error("La cita no existe.");

  const where: Prisma.AppointmentWhereInput =
    current.recurrenceId && scope !== "solo_esta"
      ? {
          clinicId: user.clinicId,
          recurrenceId: current.recurrenceId,
          deletedAt: null,
          ...(scope === "esta_y_siguientes" ? { startsAt: { gte: current.startsAt } } : {}),
        }
      : { id: appointmentId };

  await prisma.$transaction(async (tx) => {
    const targets = await tx.appointment.findMany({ where, select: { id: true } });
    await tx.appointment.updateMany({ where, data: { status: "cancelada" } });
    for (const target of targets) await cancelAppointmentReminders(tx, target.id);
  });

  await audit(user, {
    action: "appointment.cancel",
    entityType: "appointment",
    entityId: appointmentId,
    patientId: current.patientId,
    metadata: { scope },
  });
}
