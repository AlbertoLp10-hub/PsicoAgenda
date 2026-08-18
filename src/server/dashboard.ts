import "server-only";
import { prisma } from "@/lib/prisma";
import type { SessionUser } from "@/lib/auth";
import { decrypt } from "@/lib/crypto";
import { endOfDay, startOfDay } from "@/lib/dates";
import { listAppointments, type AgendaEntry } from "@/server/agenda";

export type DashboardPending = { label: string; href: string };

export type Dashboard = {
  todayCount: number;
  upcomingWorkshops: number;
  activePatients: number;
  nextAppointment:
    | (AgendaEntry & { lastSessionTopic: string | null; pendingNext: string | null })
    | null;
  today: AgendaEntry[];
  reminders: { id: string; fireAt: Date; label: string }[];
  pendings: DashboardPending[];
};

export async function getDashboard(user: SessionUser): Promise<Dashboard> {
  const now = new Date();
  const today = await listAppointments(user, { from: startOfDay(now), to: endOfDay(now) });

  const [activePatients, upcomingWorkshops, nextRaw, reminders, patientsWithoutNext, sessionlessAppointments] =
    await Promise.all([
      prisma.patient.count({ where: { clinicId: user.clinicId, status: "activo", deletedAt: null } }),
      prisma.workshop.count({
        where: { clinicId: user.clinicId, startsAt: { gte: now }, status: "programado" },
      }),
      prisma.appointment.findFirst({
        where: {
          clinicId: user.clinicId,
          deletedAt: null,
          startsAt: { gte: now },
          status: { notIn: ["cancelada", "realizada"] },
        },
        orderBy: { startsAt: "asc" },
        include: {
          patient: {
            include: {
              sessions: { where: { deletedAt: null }, orderBy: { sessionNumber: "desc" }, take: 1 },
            },
          },
        },
      }),
      prisma.reminder.findMany({
        where: { clinicId: user.clinicId, status: "pendiente", enabled: true },
        orderBy: { fireAt: "asc" },
        take: 5,
        include: {
          appointment: { include: { patient: { select: { fullName: true } } } },
          workshop: { select: { name: true } },
        },
      }),
      prisma.patient.count({
        where: {
          clinicId: user.clinicId,
          status: "activo",
          deletedAt: null,
          appointments: { none: { startsAt: { gte: now }, deletedAt: null, status: { not: "cancelada" } } },
        },
      }),
      prisma.appointment.count({
        where: {
          clinicId: user.clinicId,
          deletedAt: null,
          startsAt: { lt: now },
          status: { in: ["pendiente", "confirmada"] },
          patientId: { not: null },
          sessions: { none: {} },
        },
      }),
    ]);

  const lastSession = nextRaw?.patient?.sessions[0];

  const pendings: DashboardPending[] = [];
  if (sessionlessAppointments > 0) {
    pendings.push({
      label: `${sessionlessAppointments} ${sessionlessAppointments === 1 ? "sesión pendiente" : "sesiones pendientes"} de registrar`,
      href: "/sesiones",
    });
  }
  if (patientsWithoutNext > 0) {
    pendings.push({
      label: `${patientsWithoutNext} ${patientsWithoutNext === 1 ? "paciente sin próxima consulta" : "pacientes sin próxima consulta"}`,
      href: "/pacientes?filtro=sin_proxima",
    });
  }

  return {
    todayCount: today.filter((a) => a.status !== "cancelada").length,
    upcomingWorkshops,
    activePatients,
    nextAppointment: nextRaw
      ? {
          id: nextRaw.id,
          startsAt: nextRaw.startsAt,
          durationMin: nextRaw.durationMin,
          type: nextRaw.type,
          status: nextRaw.status,
          modality: nextRaw.modality,
          location: nextRaw.location,
          title: nextRaw.patient ? decrypt(nextRaw.patient.fullName) : nextRaw.title ?? "Actividad",
          patientId: nextRaw.patientId,
          patientName: nextRaw.patient ? decrypt(nextRaw.patient.fullName) : null,
          lastSessionTopic: lastSession ? decrypt(lastSession.topic) : null,
          pendingNext: lastSession?.pendingNext ? decrypt(lastSession.pendingNext) : null,
        }
      : null,
    today,
    reminders: reminders.map((reminder) => ({
      id: reminder.id,
      fireAt: reminder.fireAt,
      label: reminder.workshop
        ? `Taller: ${reminder.workshop.name}`
        : reminder.appointment?.patient
          ? `Consulta con ${decrypt(reminder.appointment.patient.fullName)}`
          : reminder.customTitle ?? "Recordatorio",
    })),
    pendings,
  };
}
