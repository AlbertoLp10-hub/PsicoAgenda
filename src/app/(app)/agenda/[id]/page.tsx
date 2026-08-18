import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getAppointment } from "@/server/agenda";
import { formatDate, formatDateTime, formatTime } from "@/lib/dates";
import { offsetLabel } from "@/lib/reminder-offsets";
import { PageHeader, StatusBadge } from "@/components/ui";
import { EditAppointmentForm } from "./EditAppointmentForm";

export const dynamic = "force-dynamic";

export default async function AppointmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const appointment = await getAppointment(user, id);
  if (!appointment) notFound();

  return (
    <div className="space-y-4">
      <PageHeader
        title={appointment.patient?.fullName ?? appointment.title ?? "Actividad"}
        subtitle={formatDateTime(appointment.startsAt)}
        back={{ href: "/agenda", label: "Agenda" }}
        action={<StatusBadge status={appointment.status} />}
      />

      <section className="card space-y-1 text-sm">
        <p>
          <span className="text-[var(--muted)]">Tipo: </span>
          <span className="capitalize">{appointment.type.replaceAll("_", " ")}</span>
        </p>
        <p>
          <span className="text-[var(--muted)]">Duración: </span>
          {appointment.durationMin} min
        </p>
        <p>
          <span className="text-[var(--muted)]">Modalidad: </span>
          <span className="capitalize">{appointment.modality}</span>
        </p>
        {appointment.location && (
          <p>
            <span className="text-[var(--muted)]">Lugar: </span>
            {appointment.location}
          </p>
        )}
        {appointment.notes && (
          <p>
            <span className="text-[var(--muted)]">Notas: </span>
            {appointment.notes}
          </p>
        )}
        {appointment.isRecurring && (
          <p className="text-[var(--muted)]">Forma parte de una serie semanal.</p>
        )}
      </section>

      {appointment.patient && (
        <section className="card space-y-2">
          <h2 className="section-title">Antes de la sesión</h2>
          {appointment.lastSession ? (
            <div className="text-sm">
              <p>
                Sesión #{appointment.lastSession.sessionNumber} del{" "}
                {formatDate(appointment.lastSession.date)}: {appointment.lastSession.topic}
              </p>
              {appointment.lastSession.pendingNext && (
                <p className="text-[var(--muted)]">
                  Pendiente: {appointment.lastSession.pendingNext}
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-[var(--muted)]">Aún no hay sesiones registradas.</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Link href={`/pacientes/${appointment.patient.id}`} className="btn-secondary flex-1">
              Ver expediente
            </Link>
            <Link
              href={`/sesiones/nueva?paciente=${appointment.patient.id}&cita=${appointment.id}`}
              className="btn-primary flex-1"
            >
              Registrar sesión
            </Link>
          </div>
        </section>
      )}

      <section className="card">
        <h2 className="section-title">Recordatorios</h2>
        {appointment.reminders.length === 0 ? (
          <p className="mt-1 text-sm text-[var(--muted)]">Sin recordatorios activos.</p>
        ) : (
          <ul className="mt-1 space-y-1 text-sm">
            {appointment.reminders.map((reminder) => (
              <li key={reminder.id} className="flex justify-between gap-3">
                <span>{offsetLabel(reminder.offsetMinutes)}</span>
                <span className="text-[var(--muted)]">
                  {formatDate(reminder.fireAt)} {formatTime(reminder.fireAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <EditAppointmentForm
        appointment={{
          id: appointment.id,
          startsAt: appointment.startsAt.toISOString(),
          durationMin: appointment.durationMin,
          location: appointment.location,
          modality: appointment.modality,
          status: appointment.status,
          notes: appointment.notes,
          isRecurring: appointment.isRecurring,
        }}
      />
    </div>
  );
}
