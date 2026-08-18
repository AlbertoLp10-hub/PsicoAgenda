import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getPatient } from "@/server/patients";
import { listSessions } from "@/server/sessions";
import { formatDate } from "@/lib/dates";
import { EmptyState, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function PatientSessionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const patient = await getPatient(user, id);
  if (!patient) notFound();
  const sessions = await listSessions(user, { patientId: id });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Historial de sesiones"
        subtitle={patient.fullName}
        back={{ href: `/pacientes/${id}`, label: "Expediente" }}
        action={
          <Link href={`/sesiones/nueva?paciente=${id}`} className="btn-primary">
            + Sesión
          </Link>
        }
      />

      {sessions.length === 0 ? (
        <EmptyState title="Sin sesiones registradas" />
      ) : (
        <ul className="space-y-2">
          {sessions.map((session) => (
            <li key={session.id}>
              <Link href={`/sesiones/${session.id}`} className="card block">
                <span className="font-medium">
                  #{session.sessionNumber} · {formatDate(session.date)}
                </span>
                <span className="block text-sm text-[var(--muted)]">{session.topic}</span>
                {session.pendingNext && (
                  <span className="block text-sm text-[var(--muted)]">
                    Pendiente: {session.pendingNext}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
