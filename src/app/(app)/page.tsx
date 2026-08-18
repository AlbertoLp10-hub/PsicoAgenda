import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getDashboard } from "@/server/dashboard";
import { formatLongDate, formatTime, greeting, timeUntil } from "@/lib/dates";
import { EmptyState, StatCard, StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  const data = await getDashboard(user);
  const now = new Date();
  const firstName = user.fullName.split(" ")[0];

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">
          {greeting()}, {firstName}
        </h1>
        <p className="text-sm capitalize text-[var(--muted)]">{formatLongDate(now)}</p>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard label="Consultas de hoy" value={data.todayCount} href="/agenda" />
        <StatCard label="Talleres próximos" value={data.upcomingWorkshops} href="/agenda?vista=mes" />
        <StatCard label="Pacientes activos" value={data.activePatients} href="/pacientes" />
      </div>

      <section className="card">
        <h2 className="section-title">Próxima consulta</h2>
        {data.nextAppointment ? (
          <div className="mt-2 space-y-2">
            <p className="text-2xl font-semibold">{formatTime(data.nextAppointment.startsAt)}</p>
            <p className="text-lg">{data.nextAppointment.title}</p>
            <p className="text-sm text-[var(--muted)]">
              Faltan {timeUntil(data.nextAppointment.startsAt, now)}
            </p>
            {data.nextAppointment.lastSessionTopic && (
              <p className="text-sm text-[var(--muted)]">
                Última sesión: {data.nextAppointment.lastSessionTopic}
              </p>
            )}
            {data.nextAppointment.pendingNext && (
              <p className="text-sm text-[var(--muted)]">
                Pendiente: {data.nextAppointment.pendingNext}
              </p>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              {data.nextAppointment.patientId && (
                <Link
                  href={`/pacientes/${data.nextAppointment.patientId}`}
                  className="btn-primary flex-1"
                >
                  Ver expediente
                </Link>
              )}
              <Link href={`/agenda/${data.nextAppointment.id}`} className="btn-secondary flex-1">
                Ver cita
              </Link>
            </div>
          </div>
        ) : (
          <p className="mt-2 text-sm text-[var(--muted)]">No tienes consultas programadas.</p>
        )}
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="section-title">Agenda del día</h2>
          <Link href="/agenda" className="text-sm text-[var(--primary)]">
            Ver agenda
          </Link>
        </div>
        {data.today.length === 0 ? (
          <EmptyState title="Sin actividades hoy" description="Disfruta el día libre." />
        ) : (
          <ul className="space-y-2">
            {data.today.map((entry) => (
              <li key={entry.id}>
                <Link href={`/agenda/${entry.id}`} className="card flex items-center gap-3">
                  <span className="w-20 shrink-0 text-sm font-semibold">
                    {formatTime(entry.startsAt)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{entry.title}</span>
                    <span className="block text-sm text-[var(--muted)]">
                      {entry.type.replaceAll("_", " ")}
                    </span>
                  </span>
                  <StatusBadge status={entry.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="section-title">Recordatorios próximos</h2>
          <Link href="/recordatorios" className="text-sm text-[var(--primary)]">
            Ver todos
          </Link>
        </div>
        {data.reminders.length === 0 ? (
          <EmptyState title="Sin recordatorios pendientes" />
        ) : (
          <ul className="card divide-y divide-[var(--border)]">
            {data.reminders.map((reminder) => (
              <li key={reminder.id} className="flex justify-between gap-3 py-2 text-sm first:pt-0 last:pb-0">
                <span>{reminder.label}</span>
                <span className="shrink-0 text-[var(--muted)]">
                  en {timeUntil(reminder.fireAt, now)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="section-title">Pendientes</h2>
        {data.pendings.length === 0 ? (
          <EmptyState title="Todo al día" />
        ) : (
          <ul className="card divide-y divide-[var(--border)]">
            {data.pendings.map((pending) => (
              <li key={pending.href + pending.label} className="py-2 first:pt-0 last:pb-0">
                <Link href={pending.href} className="text-sm text-[var(--primary)]">
                  {pending.label}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
