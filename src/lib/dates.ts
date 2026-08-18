import { format, formatDistanceStrict, isSameDay } from "date-fns";
import { es } from "date-fns/locale";

export function formatDate(date: Date): string {
  return format(date, "dd/MM/yyyy");
}

export function formatLongDate(date: Date): string {
  return format(date, "EEEE d 'de' MMMM", { locale: es });
}

export function formatTime(date: Date): string {
  return format(date, "h:mm a");
}

export function formatDateTime(date: Date): string {
  return `${formatDate(date)} — ${formatTime(date)}`;
}

export function timeUntil(date: Date, from: Date = new Date()): string {
  return formatDistanceStrict(date, from, { locale: es, addSuffix: false });
}

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function startOfWeek(date: Date): Date {
  const d = startOfDay(date);
  const day = (d.getDay() + 6) % 7; // semana inicia el lunes
  d.setDate(d.getDate() - day);
  return d;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function startOfMonth(date: Date): Date {
  const d = startOfDay(date);
  d.setDate(1);
  return d;
}

export function endOfMonth(date: Date): Date {
  const d = startOfMonth(date);
  d.setMonth(d.getMonth() + 1);
  d.setMilliseconds(-1);
  return d;
}

export function greeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return "Buenos días";
  if (hour < 19) return "Buenas tardes";
  return "Buenas noches";
}

export { isSameDay };

/** Convierte los valores de un <input type="datetime-local"> a Date. */
export function parseLocalDateTime(value: string): Date {
  return new Date(value);
}

export function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}
