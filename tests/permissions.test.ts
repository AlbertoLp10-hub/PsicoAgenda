import { describe, expect, it } from "vitest";
import { assertCan, can } from "@/lib/permissions";

describe("permisos por rol", () => {
  it("el asistente no accede al contenido clínico", () => {
    expect(can({ role: "assistant" }, "patient.read")).toBe(true);
    expect(can({ role: "assistant" }, "clinical.read")).toBe(false);
    expect(can({ role: "assistant" }, "session.read")).toBe(false);
  });

  it("el psicólogo trabaja el expediente pero no administra usuarios", () => {
    expect(can({ role: "psychologist" }, "session.write")).toBe(true);
    expect(can({ role: "psychologist" }, "user.manage")).toBe(false);
  });

  it("solo lectura no puede escribir", () => {
    expect(() => assertCan({ role: "readonly" }, "agenda.write")).toThrow();
  });
});
