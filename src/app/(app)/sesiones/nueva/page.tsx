import { requireUser } from "@/lib/auth";
import { listPatients } from "@/server/patients";
import { getPatient } from "@/server/patients";
import { PageHeader } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { SessionForm } from "./SessionForm";

export const dynamic = "force-dynamic";

export default async function NewSessionPage({
  searchParams,
}: {
  searchParams: Promise<{ paciente?: string; cita?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const patients = await listPatients(user, { filter: "todos" });
  const patient = params.paciente ? await getPatient(user, params.paciente) : null;
  const lastSession = patient?.sessions[0] ?? null;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Registrar sesión"
        subtitle={patient?.fullName}
        back={{ href: patient ? `/pacientes/${patient.id}` : "/sesiones", label: "Volver" }}
      />

      {lastSession && (
        <section className="card text-sm">
          <h2 className="section-title">Última sesión</h2>
          <p>
            #{lastSession.sessionNumber} · {formatDate(lastSession.date)} · {lastSession.topic}
          </p>
          {lastSession.pendingNext && (
            <p className="text-[var(--muted)]">Quedó pendiente: {lastSession.pendingNext}</p>
          )}
        </section>
      )}

      <SessionForm
        patients={patients.map((item) => ({ id: item.id, name: item.fullName }))}
        defaultPatientId={params.paciente}
        appointmentId={params.cita}
      />
    </div>
  );
}
