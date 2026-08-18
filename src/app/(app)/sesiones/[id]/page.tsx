import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getSession } from "@/server/sessions";
import { formatDate, formatDateTime } from "@/lib/dates";
import { PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

function Block({ title, value }: { title: string; value: string | null }) {
  if (!value) return null;
  return (
    <div>
      <p className="field-label">{title}</p>
      <p className="whitespace-pre-line text-sm">{value}</p>
    </div>
  );
}

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const session = await getSession(user, id);
  if (!session) notFound();

  return (
    <div className="space-y-4">
      <PageHeader
        title={`Sesión #${session.sessionNumber}`}
        subtitle={`${session.patient.fullName} · ${formatDate(session.date)}`}
        back={{ href: `/pacientes/${session.patient.id}/sesiones`, label: "Historial" }}
      />

      <section className="card space-y-3">
        <Block title="Tema" value={session.topic} />
        <Block title="Qué se trabajó" value={session.whatWasWorked} />
        <Block title="Intervención" value={session.intervention} />
        <Block title="Respuesta del paciente" value={session.patientResponse} />
        <Block title="Tarea" value={session.homework} />
        <Block title="Dónde se quedó" value={session.whereItStopped} />
        <Block title="Pendiente para la próxima" value={session.pendingNext} />
        <Block title="Observaciones" value={session.observations} />
      </section>

      <section className="card text-sm">
        <h2 className="section-title">Próxima consulta</h2>
        {session.nextAppointment ? (
          <Link
            href={`/agenda/${session.nextAppointment.id}`}
            className="text-[var(--primary)]"
          >
            {formatDateTime(session.nextAppointment.startsAt)}
          </Link>
        ) : (
          <Link
            href={`/agenda/nueva?paciente=${session.patient.id}`}
            className="text-[var(--primary)]"
          >
            Programar próxima consulta
          </Link>
        )}
      </section>
    </div>
  );
}
