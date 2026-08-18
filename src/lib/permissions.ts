import type { Role } from "@prisma/client";
import type { SessionUser } from "@/lib/auth";

export type Permission =
  | "patient.read"
  | "patient.write"
  | "clinical.read"
  | "clinical.write"
  | "agenda.read"
  | "agenda.write"
  | "session.read"
  | "session.write"
  | "document.read"
  | "document.write"
  | "workshop.read"
  | "workshop.write"
  | "reminder.write"
  | "stats.read"
  | "audit.read"
  | "user.manage";

const ALL: Permission[] = [
  "patient.read",
  "patient.write",
  "clinical.read",
  "clinical.write",
  "agenda.read",
  "agenda.write",
  "session.read",
  "session.write",
  "document.read",
  "document.write",
  "workshop.read",
  "workshop.write",
  "reminder.write",
  "stats.read",
  "audit.read",
  "user.manage",
];

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  owner: ALL,
  psychologist: ALL.filter((p) => p !== "user.manage" && p !== "audit.read"),
  // El personal administrativo no ve contenido clínico.
  assistant: [
    "patient.read",
    "patient.write",
    "agenda.read",
    "agenda.write",
    "workshop.read",
    "workshop.write",
    "reminder.write",
  ],
  supervisor: ["patient.read", "clinical.read", "agenda.read", "session.read", "document.read"],
  readonly: ["patient.read", "agenda.read"],
};

export function can(user: Pick<SessionUser, "role">, permission: Permission): boolean {
  return ROLE_PERMISSIONS[user.role].includes(permission);
}

export function assertCan(user: Pick<SessionUser, "role">, permission: Permission): void {
  if (!can(user, permission)) {
    throw new Error("No tienes permiso para realizar esta acción.");
  }
}
