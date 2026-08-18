import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getPatient } from "@/server/patients";
import { CLINICAL_FLAGS } from "@/lib/clinical";
import { formatDate, formatDateTime } from "@/lib/dates";
import { EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import { PatientStatusForm } from "./PatientStatusForm";

export const dynamic = "force-dynamic";

export default async function PatientPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const patient = await getPatient(user, id);
  if (!patient) notFound();

  const activeFlags = patient.clinicalFlags.filter((flag) => flag.value === "si");
  const lastSession = patient.sessions[0];

  return (
    <div className="space-y-4">
      <PageHeader
        title={patient.fullName}
        subtitle={`${patient.code}${patient.age !== null ? ` · ${patient.age} años` : ""}`}
        back={{ href: "/pacientes", label: "Pacientes" }}
        action={<StatusBadge status={patient.status} />}
      />

      <div className="flex flex-wrap gap-2">
        <Link href={`/sesiones/nueva?paciente=${patient.id}`} className="btn-primary flex-1">
          Registrar sesión
        </Link>
        <Link href={`/agenda/nueva?paciente=${patient.id}`} className="btn-secondary flex-1">
          Agendar consulta
        </Link>
      </div>

      <section className="card space-y-1 text-sm">
        <h2 className="section-title">Resumen</h2>
        <p>
          <span className="text-[var(--muted)]">Próxima consulta: </span>
          {patient.nextAppointment ? (
            <Link href={`/agenda/${patient.nextAppointment.id}`} className="text-[var(--primary)]">
              {formatDateTime(patient.nextAppointment.startsAt)}
            </Link>
          ) : (
            "sin programar"
          )}
        </p>
        <p>
          <span className="text-[var(--muted)]">Última sesión: </span>
          {lastSession
            ? `#${lastSession.sessionNumber} · ${formatDate(lastSession.date)} · ${lastSession.topic}`
            : "sin sesiones"}
        </p>
        {lastSession?.pendingNext && (
          <p>
            <span className="text-[var(--muted)]">Pendiente para la próxima: </span>
            {lastSession.pendingNext}
          </p>
        )}
        {activeFlags.length > 0 && (
          <p className="pt-1">
            {activeFlags.map((flag) => (
              <span key={flag.flagType} className="badge mr-1 bg-amber-50 text-amber-700">
                {CLINICAL_FLAGS.find((f) => f.type === flag.flagType)?.label ?? flag.flagType}
              </span>
            ))}
          </p>
        )}
      </section>

      <section className="card space-y-1 text-sm">
        <h2 className="section-title">Datos personales</h2>
        {patient.phone && <p>Teléfono: {patient.phone}</p>}
        {patient.email && <p>Correo: {patient.email}</p>}
        {patient.address && <p>Dirección: {patient.address}</p>}
        {patient.occupation && <p>Ocupación: {patient.occupation}</p>}
        {patient.emergencyContactName && (
          <p>
            Emergencia: {patient.emergencyContactName}
            {patient.emergencyContactPhone ? ` · ${patient.emergencyContactPhone}` : ""}
          </p>
        )}
      </section>

      {(patient.relationship || patient.children.length > 0 || patient.parents.length > 0) && (
        <section className="card space-y-1 text-sm">
          <h2 className="section-title">Familia</h2>
          {patient.relationship && (
            <p>
              {patient.relationship.hasPartner
                ? `Pareja: ${patient.relationship.partnerName ?? "sí"}`
                : "Sin pareja"}
              {patient.relationship.maritalStatus
                ? ` · ${patient.relationship.maritalStatus.replaceAll("_", " ")}`
                : ""}
            </p>
          )}
          {patient.children.length > 0 && (
            <p>
              Hijos:{" "}
              {patient.children
                .map((child) => `${child.name}${child.age !== null ? ` (${child.age})` : ""}`)
                .join(", ")}
            </p>
          )}
          {patient.parents.map((parent) => (
            <p key={parent.id} className="capitalize">
              {parent.kind}: {parent.name ?? "sin nombre"}
              {parent.isAlive ? "" : " (finado)"}
            </p>
          ))}
        </section>
      )}

      {patient.psychHistory && (
        <section className="card space-y-1 text-sm">
          <h2 className="section-title">Antecedentes</h2>
          <p>Terapia previa: {patient.psychHistory.hadPreviousTherapy ? "sí" : "no"}</p>
          {patient.psychHistory.previousTherapyDetails && (
            <p className="text-[var(--muted)]">{patient.psychHistory.previousTherapyDetails}</p>
          )}
          <p>Atención psiquiátrica: {patient.psychHistory.hadPsychiatricCare ? "sí" : "no"}</p>
          {patient.psychHistory.previousDiagnoses && (
            <p>Diagnósticos previos: {patient.psychHistory.previousDiagnoses}</p>
          )}
          {patient.psychHistory.griefNotes && <p>Duelos: {patient.psychHistory.griefNotes}</p>}
        </section>
      )}

      {patient.medications.length > 0 && (
        <section className="card space-y-1 text-sm">
          <h2 className="section-title">Medicamentos</h2>
          {patient.medications.map((med) => (
            <p key={med.id}>
              {med.name}
              {med.dose ? ` · ${med.dose}` : ""}
              {med.frequency ? ` · ${med.frequency}` : ""}
            </p>
          ))}
        </section>
      )}

      {patient.currentConsult && (
        <section className="card space-y-1 text-sm">
          <h2 className="section-title">Motivo de consulta actual</h2>
          {patient.currentConsult.reasons && <p>{patient.currentConsult.reasons}</p>}
          {patient.currentConsult.initialGoals && (
            <p className="text-[var(--muted)]">Objetivos: {patient.currentConsult.initialGoals}</p>
          )}
        </section>
      )}

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="section-title">Historial de sesiones</h2>
          <Link href={`/pacientes/${patient.id}/sesiones`} className="text-sm text-[var(--primary)]">
            Ver todas
          </Link>
        </div>
        {patient.sessions.length === 0 ? (
          <EmptyState title="Sin sesiones registradas" />
        ) : (
          <ul className="space-y-2">
            {patient.sessions.slice(0, 5).map((session) => (
              <li key={session.id}>
                <Link href={`/sesiones/${session.id}`} className="card block">
                  <span className="font-medium">
                    #{session.sessionNumber} · {formatDate(session.date)}
                  </span>
                  <span className="block text-sm text-[var(--muted)]">{session.topic}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {patient.pendingTasks.length > 0 && (
        <section className="card">
          <h2 className="section-title">Pendientes</h2>
          <ul className="mt-1 list-disc pl-5 text-sm">
            {patient.pendingTasks.map((task) => (
              <li key={task.id}>{task.title}</li>
            ))}
          </ul>
        </section>
      )}

      <PatientStatusForm patientId={patient.id} status={patient.status} />
    </div>
  );
}
