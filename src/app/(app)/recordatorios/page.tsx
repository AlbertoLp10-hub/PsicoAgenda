import Link from "next/link";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { listReminders, setReminderEnabled } from "@/server/reminders";
import { formatDateTime } from "@/lib/dates";
import { EmptyState, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

async function toggleReminder(form: FormData): Promise<void> {
  "use server";
  const user = await requireUser();
  await setReminderEnabled(user, String(form.get("id")), form.get("enabled") === "si");
  revalidatePath("/recordatorios");
}

export default async function RemindersPage() {
  const user = await requireUser();
  const reminders = await listReminders(user);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Recordatorios"
        subtitle="Avisos programados para tus próximas actividades"
      />

      <p className="card text-sm text-[var(--muted)]">
        Las notificaciones son genéricas: nunca incluyen el nombre del paciente ni información
        clínica.
      </p>

      {reminders.length === 0 ? (
        <EmptyState title="Sin recordatorios programados" />
      ) : (
        <ul className="space-y-2">
          {reminders.map((reminder) => (
            <li key={reminder.id} className="card flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium capitalize">{reminder.target}</p>
                <p className="text-sm text-[var(--muted)]">
                  {reminder.offsetLabel} · {formatDateTime(reminder.fireAt)}
                </p>
                {reminder.appointmentId && (
                  <Link
                    href={`/agenda/${reminder.appointmentId}`}
                    className="text-sm text-[var(--primary)]"
                  >
                    Ver cita
                  </Link>
                )}
              </div>
              <form action={toggleReminder}>
                <input type="hidden" name="id" value={reminder.id} />
                <input type="hidden" name="enabled" value={reminder.enabled ? "no" : "si"} />
                <button
                  type="submit"
                  className={reminder.enabled ? "btn-secondary" : "btn-primary"}
                >
                  {reminder.enabled ? "Desactivar" : "Activar"}
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
