import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { logoutAction } from "../actions";

export const dynamic = "force-dynamic";

const LINKS = [
  { href: "/recordatorios", label: "Recordatorios" },
  { href: "/sesiones", label: "Historial de sesiones" },
  { href: "/pacientes?filtro=sin_proxima", label: "Pacientes sin próxima consulta" },
];

const ROLE_LABELS: Record<string, string> = {
  owner: "Titular del consultorio",
  psychologist: "Psicólogo(a)",
  assistant: "Asistente",
  supervisor: "Supervisor(a)",
  readonly: "Solo lectura",
};

export default async function MorePage() {
  const user = await requireUser();

  return (
    <div className="space-y-4">
      <PageHeader title="Más" subtitle={user.fullName} />

      <section className="card text-sm">
        <p>{user.email}</p>
        <p className="text-[var(--muted)]">{ROLE_LABELS[user.role] ?? user.role}</p>
        <p className="text-[var(--muted)]">
          Bloqueo automático tras {user.idleLockMinutes} minutos de inactividad.
        </p>
      </section>

      <ul className="card divide-y divide-[var(--border)]">
        {LINKS.map((link) => (
          <li key={link.href} className="py-3 first:pt-0 last:pb-0">
            <Link href={link.href} className="text-[var(--primary)]">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>

      <form action={logoutAction}>
        <button type="submit" className="btn-danger w-full">
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}
