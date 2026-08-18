import { DEFAULT_OFFSETS, REMINDER_OFFSETS } from "@/lib/reminder-offsets";

export function ReminderPicker({
  name = "reminders",
  selected = DEFAULT_OFFSETS,
}: {
  name?: string;
  selected?: number[];
}) {
  return (
    <fieldset>
      <legend className="field-label">Recordatorios</legend>
      <div className="space-y-2">
        {REMINDER_OFFSETS.map((offset) => (
          <label key={offset.minutes} className="flex min-h-[44px] items-center gap-3 text-base">
            <input
              type="checkbox"
              name={name}
              value={offset.minutes}
              defaultChecked={selected.includes(offset.minutes)}
              className="h-5 w-5 accent-[var(--primary)]"
            />
            {offset.label}
          </label>
        ))}
      </div>
      <p className="mt-2 text-xs text-[var(--muted)]">
        Las notificaciones son genéricas y no incluyen información clínica ni el nombre del
        paciente.
      </p>
    </fieldset>
  );
}
