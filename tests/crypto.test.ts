import { beforeAll, describe, expect, it } from "vitest";

beforeAll(() => {
  process.env.APP_ENCRYPTION_KEY ??= "a".repeat(64);
  process.env.APP_BLIND_INDEX_KEY ??= "b".repeat(64);
});

describe("cifrado de datos sensibles", () => {
  it("descifra el valor original y no lo guarda en claro", async () => {
    const { encrypt, decrypt } = await import("@/lib/crypto");
    const value = "Ana Ruiz";
    const encrypted = encrypt(value);

    expect(encrypted).not.toContain(value);
    expect(decrypt(encrypted)).toBe(value);
  });

  it("genera textos distintos para el mismo valor", async () => {
    const { encrypt } = await import("@/lib/crypto");
    expect(encrypt("Ana Ruiz")).not.toBe(encrypt("Ana Ruiz"));
  });

  it("usa un índice ciego estable e insensible a mayúsculas y acentos", async () => {
    const { blindIndex } = await import("@/lib/crypto");
    expect(blindIndex("Ana Ruiz")).toBe(blindIndex("  ANA RUIZ "));
    expect(blindIndex("Ana Ruíz")).toBe(blindIndex("ana ruiz"));
    expect(blindIndex("Ana Ruiz")).not.toBe(blindIndex("Ana Ruizz"));
  });
});
