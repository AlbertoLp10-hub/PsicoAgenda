import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listAppointments } from "@/server/agenda";
import {
  addDays,
  endOfDay,
  endOfMonth,
  formatLongDate,
  formatTime,
  isSameDay,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "@/lib/dates";
import { EmptyState, PageHeader, StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

type View = "dia" | "semana" | "mes";

function rangeFor(view: View, date: Date) {
  if (view === "semana") {
    const from = startOfWeek(date);
    return { from, to: endOfDay(addDays(from, 6)) };
  }
  if (view === "mes") return { from: startOfMonth(date), to: endOfMonth(date) };
  return { from: startOfDay(date), to: endOfDay(date) };
}

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ vista?: string; fecha?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const view: View = params.vista === "semana" || params.vista === "mes" ? params.vista : "dia";
  const date = params.fecha ? new Date(`${params.fecha}T12:00:00`) : new Date();
  const range = rangeFor(view, date);
  const entries = await listAppointments(user, range);

  const days = new Map<string, typeof entries>();
  for (const entry of entries) {
    const key = startOfDay(entry.startsAt).toISOString();
    days.set(key, [...(days.get(key) ?? []), entry]);
  }

  const isoDate = (value: Date) => value.toISOString().slice(0, 10);
  const step = view === "dia" ? 1 : view === "semana" ? 7 : 30;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Agenda"
        subtitle={formatLongDate(date)}
        action={
          <Link href="/agenda/nueva" className="btn-primary">
            + Nueva
          </Link>
        }
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex overflow-hidden rounded-xl border border-[var(--border)] bg-white">
          {(["dia", "semana", "mes"] as View[]).map((option) => (
            <Link
              key={option}
              href={`/agenda?vista=${option}&fecha=${isoDate(date)}`}
              className={`min-h-[44px] px-4 py-2 text-sm capitalize ${
                option === view ? "bg-[var(--primary)] text-white" : "text-[var(--muted)]"
              }`}
            >
              {option === "dia" ? "Día" : option}
            </Link>
          ))}
        </div>
        <div className="flex gap-2">
          <Link
            href={`/agenda?vista=${view}&fecha=${isoDate(addDays(date, -step))}`}
            className="btn-secondary px-3"
            aria-label="Anterior"
          >
            ←
          </Link>
          <Link
            href={`/agenda?vista=${view}&fecha=${isoDate(addDays(date, step))}`}
            className="btn-secondary px-3"
            aria-label="Siguiente"
          >
            →
          </Link>
        </div>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          title="Sin actividades en este periodo"
          description="Crea una nueva actividad con el botón de arriba."
        />
      ) : (
        <div className="space-y-4">
          {[...days.entries()].map(([key, dayEntries]) => (
            <section key={key} className="space-y-2">
              {view !== "dia" && (
                <h2 className="section-title capitalize">
                  {formatLongDate(new Date(key))}
                  {isSameDay(new Date(key), new Date()) ? " · hoy" : ""}
                </h2>
              )}
              <ul className="space-y-2">
                {dayEntries.map((entry) => (
                  <li key={entry.id}>
                    <Link href={`/agenda/${entry.id}`} className="card flex items-center gap-3">
                      <span className="w-20 shrink-0 text-sm font-semibold">
                        {formatTime(entry.startsAt)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{entry.title}</span>
                        <span className="block text-sm capitalize text-[var(--muted)]">
                          {entry.type.replaceAll("_", " ")} · {entry.durationMin} min
                        </span>
                      </span>
                      <StatusBadge status={entry.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
