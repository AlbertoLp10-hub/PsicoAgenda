import { describe, expect, it } from "vitest";
import { fireTimes, notificationBody } from "@/lib/reminders";
import { DEFAULT_OFFSETS, offsetLabel } from "@/lib/reminder-offsets";

const now = new Date("2026-01-10T10:00:00Z");
const startsAt = new Date("2026-01-15T17:00:00Z");

describe("recordatorios", () => {
  it("descarta los avisos que ya vencieron", () => {
    const times = fireTimes(startsAt, DEFAULT_OFFSETS, now);
    expect(times.map((t) => t.offsetMinutes)).toEqual([1440, 120, 30]);
    expect(times.every((t) => t.fireAt > now)).toBe(true);
  });

  it("calcula la hora de disparo con el desfase indicado", () => {
    const [aviso] = fireTimes(startsAt, [120], now);
    expect(aviso.fireAt.toISOString()).toBe("2026-01-15T15:00:00.000Z");
  });

  it("etiqueta desfases personalizados", () => {
    expect(offsetLabel(1440)).toBe("1 día antes");
    expect(offsetLabel(180)).toBe("3 horas antes");
    expect(offsetLabel(45)).toBe("45 minutos antes");
  });

  it("no revela información clínica en la notificación", () => {
    const body = notificationBody("consulta", "mañana a las 5:00 PM");
    expect(body).toBe("Tienes una consulta programada mañana a las 5:00 PM.");
    expect(body).not.toMatch(/paciente|depresión|ansiedad/i);
  });
});
