import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hash as argonHash, verify as argonVerify } from "@node-rs/argon2";
import type { Role, User } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const SESSION_DURATION_HOURS = 12;
const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;

export function cookieName(): string {
  return process.env.SESSION_COOKIE_NAME || "psicoagenda_session";
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return argonHash(password);
}

export async function verifyPassword(hashValue: string, password: string): Promise<boolean> {
  try {
    return await argonVerify(hashValue, password);
  } catch {
    return false;
  }
}

export type SessionUser = {
  id: string;
  clinicId: string;
  fullName: string;
  email: string;
  role: Role;
  idleLockMinutes: number;
};

function toSessionUser(user: User): SessionUser {
  return {
    id: user.id,
    clinicId: user.clinicId,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    idleLockMinutes: user.idleLockMinutes,
  };
}

export type LoginResult =
  | { ok: true; user: SessionUser }
  | { ok: false; error: string };

export async function login(
  email: string,
  password: string,
  context: { ip?: string; userAgent?: string } = {},
): Promise<LoginResult> {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
  const genericError = "Correo o contraseña incorrectos.";
  if (!user || !user.isActive) return { ok: false, error: genericError };

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return { ok: false, error: "Cuenta bloqueada temporalmente. Intenta de nuevo en unos minutos." };
  }

  const valid = await verifyPassword(user.passwordHash, password);
  if (!valid) {
    const failed = user.failedLoginCount + 1;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: failed,
        lockedUntil:
          failed >= MAX_FAILED_LOGINS ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
      },
    });
    return { ok: false, error: genericError };
  }

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_HOURS * 3_600_000);

  await prisma.$transaction([
    prisma.authSession.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        ip: context.ip,
        userAgent: context.userAgent,
        expiresAt,
      },
    }),
    prisma.user.update({
      where: { id: user.id },
      data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() },
    }),
    prisma.auditLog.create({
      data: {
        clinicId: user.clinicId,
        userId: user.id,
        action: "auth.login",
        entityType: "user",
        entityId: user.id,
        ip: context.ip,
      },
    }),
  ]);

  const store = await cookies();
  store.set(cookieName(), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return { ok: true, user: toSessionUser(user) };
}

export async function logout(): Promise<void> {
  const store = await cookies();
  const token = store.get(cookieName())?.value;
  if (token) {
    await prisma.authSession.updateMany({
      where: { tokenHash: hashToken(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  store.delete(cookieName());
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(cookieName())?.value;
  if (!token) return null;

  const session = await prisma.authSession.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  if (!session || session.revokedAt || session.expiresAt < new Date()) return null;
  if (!session.user.isActive) return null;

  return toSessionUser(session.user);
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
