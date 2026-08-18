import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

const PREFIX = "enc.v1.";

function keyFrom(envName: string): Buffer {
  const raw = process.env[envName];
  if (!raw) throw new Error(`Falta la variable de entorno ${envName}`);
  const key = Buffer.from(raw, "base64");
  if (key.length < 32) {
    throw new Error(`${envName} debe ser una clave de al menos 32 bytes en base64`);
  }
  return key.subarray(0, 32);
}

/** Cifra un valor sensible con AES-256-GCM. */
export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFrom("APP_ENCRYPTION_KEY"), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return PREFIX + Buffer.concat([iv, tag, data]).toString("base64");
}

/** Descifra un valor previamente cifrado. Devuelve el valor tal cual si no está cifrado. */
export function decrypt(value: string): string {
  if (!value.startsWith(PREFIX)) return value;
  const buf = Buffer.from(value.slice(PREFIX.length), "base64");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const data = buf.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", keyFrom("APP_ENCRYPTION_KEY"), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

export function encryptOptional(value: string | null | undefined): string | null {
  if (value === null || value === undefined || value === "") return null;
  return encrypt(value);
}

export function decryptOptional(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return decrypt(value);
}

/** Normaliza texto para búsqueda: sin acentos, minúsculas, espacios colapsados. */
export function normalizeForSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Índice ciego: permite buscar por igualdad exacta sobre un campo cifrado
 * sin exponer su contenido en la base de datos.
 */
export function blindIndex(value: string): string {
  return createHmac("sha256", keyFrom("APP_BLIND_INDEX_KEY"))
    .update(normalizeForSearch(value))
    .digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}
