import Link from "next/link";
import clsx from "clsx";
import type { ReactNode } from "react";

export function PageHeader({
  title,
  subtitle,
  action,
  back,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="mb-4">
      {back && (
        <Link href={back.href} className="text-sm text-[var(--primary)]">
          ← {back.label}
        </Link>
      )}
      <div className="mt-1 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{title}</h1>
          {subtitle && <p className="text-sm text-[var(--muted)]">{subtitle}</p>}
        </div>
        {action}
      </div>
    </header>
  );
}

export function StatCard({ label, value, href }: { label: string; value: ReactNode; href?: string }) {
  const content = (
    <div className="card h-full">
      <p className="text-sm text-[var(--muted)]">{label}</p>
      <p className="mt-1 text-3xl font-semibold text-[var(--primary)]">{value}</p>
    </div>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}

const STATUS_STYLES: Record<string, string> = {
  pendiente: "bg-amber-50 text-amber-700",
  confirmada: "bg-emerald-50 text-emerald-700",
  realizada: "bg-[var(--primary-soft)] text-[var(--primary)]",
  cancelada: "bg-red-50 text-red-600",
  no_asistio: "bg-gray-100 text-gray-600",
  activo: "bg-emerald-50 text-emerald-700",
  inactivo: "bg-gray-100 text-gray-600",
  alta: "bg-sky-50 text-sky-700",
};

const STATUS_LABELS: Record<string, string> = {
  pendiente: "Pendiente",
  confirmada: "Confirmada",
  realizada: "Realizada",
  cancelada: "Cancelada",
  no_asistio: "No asistió",
  activo: "Activo",
  inactivo: "Inactivo",
  alta: "Alta",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={clsx("badge", STATUS_STYLES[status] ?? "bg-gray-100 text-gray-600")}>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="card text-center">
      <p className="font-medium">{title}</p>
      {description && <p className="mt-1 text-sm text-[var(--muted)]">{description}</p>}
    </div>
  );
}

export function Field({
  label,
  name,
  type = "text",
  defaultValue,
  required,
  placeholder,
  step,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string | number | null;
  required?: boolean;
  placeholder?: string;
  step?: string;
}) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <input
        className="field-input"
        name={name}
        type={type}
        defaultValue={defaultValue ?? undefined}
        required={required}
        placeholder={placeholder}
        step={step}
      />
    </label>
  );
}

export function TextArea({
  label,
  name,
  defaultValue,
  rows = 4,
  placeholder,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <textarea
        className="field-textarea"
        name={name}
        rows={rows}
        defaultValue={defaultValue ?? undefined}
        placeholder={placeholder}
      />
    </label>
  );
}

export function Select({
  label,
  name,
  options,
  defaultValue,
}: {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
}) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <select className="field-input" name={name} defaultValue={defaultValue}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card space-y-3">
      <h2 className="section-title">{title}</h2>
      {children}
    </section>
  );
}

export function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
      {message}
    </p>
  );
}
