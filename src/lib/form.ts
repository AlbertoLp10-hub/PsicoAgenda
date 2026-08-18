export function text(form: FormData, name: string): string | null {
  const value = form.get(name);
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function requiredText(form: FormData, name: string, label: string): string {
  const value = text(form, name);
  if (!value) throw new Error(`El campo "${label}" es obligatorio.`);
  return value;
}

export function number(form: FormData, name: string): number | null {
  const value = text(form, name);
  if (value === null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function yesNo(form: FormData, name: string): boolean {
  return form.get(name) === "si";
}

export function offsets(form: FormData, name = "reminders"): number[] {
  return form
    .getAll(name)
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value) && value > 0);
}

export function dateTime(form: FormData, name: string): Date | null {
  const value = text(form, name);
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Lee filas de campos repetibles con nombres `prefijo[indice][campo]`.
 */
export function repeatable(form: FormData, prefix: string): Record<string, string>[] {
  const rows = new Map<string, Record<string, string>>();
  const pattern = new RegExp(`^${prefix}\\[(\\w+)\\]\\[(\\w+)\\]$`);

  for (const [key, value] of form.entries()) {
    const match = key.match(pattern);
    if (!match || typeof value !== "string") continue;
    const [, rowId, field] = match;
    const row = rows.get(rowId) ?? {};
    row[field] = value.trim();
    rows.set(rowId, row);
  }

  return [...rows.values()].filter((row) => Object.values(row).some((value) => value !== ""));
}
