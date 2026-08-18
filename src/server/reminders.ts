import "server-only";
import { prisma } from "@/lib/prisma";
import type { SessionUser } from "@/lib/auth";
import { assertCan } from "@/lib/permissions";
import { offsetLabel } from "@/lib/reminder-offsets";

export type ReminderItem = {
  id: string;
  fireAt: Date;
  enabled: boolean;
  offsetLabel: string;
  target: string;
  appointmentId: string | null;
};

/**
 * Los recordatorios se listan sin datos clínicos: solo el tipo de actividad y
 * la hora en que se enviará la notificación.
 */
export async function listReminders(user: SessionUser): Promise<ReminderItem[]> {
  assertCan(user, "agenda.read");
  const reminders = await prisma.reminder.findMany({
    where: { clinicId: user.clinicId, status: "pendiente" },
    orderBy: { fireAt: "asc" },
    take: 100,
    include: {
      appointment: { select: { id: true, type: true, startsAt: true } },
      workshop: { select: { name: true } },
    },
  });

  return reminders.map((reminder) => ({
    id: reminder.id,
    fireAt: reminder.fireAt,
    enabled: reminder.enabled,
    offsetLabel: offsetLabel(reminder.offsetMinutes),
    target: reminder.workshop
      ? `Taller: ${reminder.workshop.name}`
      : reminder.appointment
        ? reminder.appointment.type.replaceAll("_", " ")
        : (reminder.customTitle ?? "Recordatorio"),
    appointmentId: reminder.appointment?.id ?? null,
  }));
}

export async function setReminderEnabled(
  user: SessionUser,
  reminderId: string,
  enabled: boolean,
): Promise<void> {
  assertCan(user, "reminder.write");
  await prisma.reminder.updateMany({
    where: { id: reminderId, clinicId: user.clinicId },
    data: { enabled },
  });
}
