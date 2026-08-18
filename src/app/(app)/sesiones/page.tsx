import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listSessions } from "@/server/sessions";
import { formatDate } from "@/lib/dates";
import { EmptyState, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function SessionsPage() {
  const user = await requireUser();
  const sessions = await listSessions(user);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sesiones"
        subtitle="Historial de todas tus sesiones registradas"
        action={
          <Link href="/sesiones/nueva" className="btn-primary">
            + Nueva
          </Link>
        }
      />

      {sessions.length === 0 ? (
        <EmptyState
          title="Sin sesiones"
          description="Registra una sesión al terminar tu próxima consulta."
        />
      ) : (
        <ul className="space-y-2">
          {sessions.map((session) => (
            <li key={session.id}>
              <Link href={`/sesiones/${session.id}`} className="card block">
                <span className="font-medium">{session.patient.fullName}</span>
                <span className="block text-sm text-[var(--muted)]">
                  #{session.sessionNumber} · {formatDate(session.date)} · {session.topic}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
