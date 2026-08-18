export const REMINDER_OFFSETS = [
  { minutes: 10080, label: "7 días antes" },
  { minutes: 4320, label: "3 días antes" },
  { minutes: 1440, label: "1 día antes" },
  { minutes: 120, label: "2 horas antes" },
  { minutes: 30, label: "30 minutos antes" },
] as const;

export const DEFAULT_OFFSETS = [10080, 1440, 120, 30];

export function offsetLabel(minutes: number): string {
  const known = REMINDER_OFFSETS.find((o) => o.minutes === minutes);
  if (known) return known.label;
  if (minutes % 1440 === 0) return `${minutes / 1440} días antes`;
  if (minutes % 60 === 0) return `${minutes / 60} horas antes`;
  return `${minutes} minutos antes`;
}
