import type { Prisma, PrismaClient } from "@prisma/client";

export { REMINDER_OFFSETS, DEFAULT_OFFSETS, offsetLabel } from "@/lib/reminder-offsets";


export function fireTimes(startsAt: Date, offsets: number[], now: Date = new Date()) {
  return offsets
    .map((offsetMinutes) => ({
      offsetMinutes,
      fireAt: new Date(startsAt.getTime() - offsetMinutes * 60_000),
    }))
    .filter((r) => r.fireAt > now);
}

type Client = PrismaClient | Prisma.TransactionClient;

/**
 * Recalcula los recordatorios de una cita: cancela los pendientes y crea los
 * nuevos que aún no han vencido. No se generan recordatorios en el pasado.
 */
export async function scheduleAppointmentReminders(
  db: Client,
  params: { clinicId: string; appointmentId: string; startsAt: Date; offsets: number[] },
): Promise<void> {
  await db.reminder.updateMany({
    where: { appointmentId: params.appointmentId, status: "pendiente" },
    data: { status: "cancelado" },
  });

  const rows = fireTimes(params.startsAt, params.offsets).map((r) => ({
    clinicId: params.clinicId,
    appointmentId: params.appointmentId,
    offsetMinutes: r.offsetMinutes,
    fireAt: r.fireAt,
  }));

  if (rows.length > 0) await db.reminder.createMany({ data: rows });
}

export async function cancelAppointmentReminders(
  db: Client,
  appointmentId: string,
): Promise<void> {
  await db.reminder.updateMany({
    where: { appointmentId, status: "pendiente" },
    data: { status: "cancelado" },
  });
}

export async function scheduleWorkshopReminders(
  db: Client,
  params: { clinicId: string; workshopId: string; startsAt: Date; offsets: number[] },
): Promise<void> {
  await db.reminder.updateMany({
    where: { workshopId: params.workshopId, status: "pendiente" },
    data: { status: "cancelado" },
  });

  const rows = fireTimes(params.startsAt, params.offsets).map((r) => ({
    clinicId: params.clinicId,
    workshopId: params.workshopId,
    offsetMinutes: r.offsetMinutes,
    fireAt: r.fireAt,
  }));

  if (rows.length > 0) await db.reminder.createMany({ data: rows });
}

/**
 * Texto de la notificación. Es deliberadamente genérico: nunca incluye nombre
 * del paciente ni información clínica.
 */
export function notificationBody(kind: "consulta" | "taller" | "personalizado", when: string): string {
  if (kind === "taller") return `Tienes un taller programado ${when}.`;
  if (kind === "personalizado") return `Tienes un recordatorio ${when}.`;
  return `Tienes una consulta programada ${when}.`;
}
