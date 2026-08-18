import { requireUser } from "@/lib/auth";
import { listPatients } from "@/server/patients";
import { PageHeader } from "@/components/ui";
import { AppointmentForm } from "./AppointmentForm";

export const dynamic = "force-dynamic";

export default async function NewAppointmentPage({
  searchParams,
}: {
  searchParams: Promise<{ paciente?: string; fecha?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const patients = await listPatients(user, { filter: "activo" });

  return (
    <div>
      <PageHeader title="Nueva actividad" back={{ href: "/agenda", label: "Agenda" }} />
      <AppointmentForm
        patients={patients.map((patient) => ({ id: patient.id, name: patient.fullName }))}
        defaultPatientId={params.paciente}
        defaultDate={params.fecha}
      />
    </div>
  );
}
