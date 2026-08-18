import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { NewPatientForm } from "./NewPatientForm";

export const dynamic = "force-dynamic";

export default async function NewPatientPage() {
  await requireUser();

  return (
    <div>
      <PageHeader
        title="Nuevo paciente"
        subtitle="Solo el nombre es obligatorio; puedes completar el resto después."
        back={{ href: "/pacientes", label: "Pacientes" }}
      />
      <NewPatientForm />
    </div>
  );
}
