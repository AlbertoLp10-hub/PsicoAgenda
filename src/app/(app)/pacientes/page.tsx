import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listPatients, type PatientListFilter } from "@/server/patients";
import { formatDate } from "@/lib/dates";
import { EmptyState, PageHeader, StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

const FILTERS: { value: PatientListFilter; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "activo", label: "Activos" },
  { value: "inactivo", label: "Inactivos" },
  { value: "alta", label: "Alta" },
  { value: "con_proxima", label: "Con próxima" },
  { value: "sin_proxima", label: "Sin próxima" },
];

export default async function PatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filtro?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const filter = (FILTERS.find((f) => f.value === params.filtro)?.value ??
    "todos") as PatientListFilter;
  const patients = await listPatients(user, { search: params.q, filter });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Pacientes"
        subtitle={`${patients.length} ${patients.length === 1 ? "resultado" : "resultados"}`}
        action={
          <Link href="/pacientes/nuevo" className="btn-primary">
            + Nuevo
          </Link>
        }
      />

      <form className="space-y-3">
        <input
          className="field-input"
          type="search"
          name="q"
          defaultValue={params.q ?? ""}
          placeholder="Buscar por nombre, teléfono o código"
        />
        <input type="hidden" name="filtro" value={filter} />
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {FILTERS.map((option) => (
            <Link
              key={option.value}
              href={`/pacientes?filtro=${option.value}${params.q ? `&q=${encodeURIComponent(params.q)}` : ""}`}
              className={`badge whitespace-nowrap ${
                option.value === filter
                  ? "bg-[var(--primary)] text-white"
                  : "bg-white text-[var(--muted)]"
              }`}
            >
              {option.label}
            </Link>
          ))}
        </div>
      </form>

      {patients.length === 0 ? (
        <EmptyState
          title="Sin pacientes"
          description="Registra tu primer paciente con el botón Nuevo."
        />
      ) : (
        <ul className="space-y-2">
          {patients.map((patient) => (
            <li key={patient.id}>
              <Link href={`/pacientes/${patient.id}`} className="card flex items-center gap-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{patient.fullName}</span>
                  <span className="block text-sm text-[var(--muted)]">
                    {patient.code}
                    {patient.age !== null ? ` · ${patient.age} años` : ""}
                    {patient.nextAppointmentAt
                      ? ` · próxima ${formatDate(patient.nextAppointmentAt)}`
                      : " · sin próxima consulta"}
                  </span>
                </span>
                <StatusBadge status={patient.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
