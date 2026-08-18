import { prisma } from "@/lib/prisma";
import type { SessionUser } from "@/lib/auth";

type AuditInput = {
  action: string;
  entityType: string;
  entityId?: string | null;
  patientId?: string | null;
  metadata?: Record<string, string | number | boolean | null>;
};

/**
 * Registra accesos y modificaciones. Nunca debe recibir contenido clínico:
 * solo identificadores y datos técnicos.
 */
export async function audit(user: SessionUser, input: AuditInput): Promise<void> {
  await prisma.auditLog.create({
    data: {
      clinicId: user.clinicId,
      userId: user.id,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      patientId: input.patientId ?? null,
      metadata: input.metadata ?? undefined,
    },
  });
}
