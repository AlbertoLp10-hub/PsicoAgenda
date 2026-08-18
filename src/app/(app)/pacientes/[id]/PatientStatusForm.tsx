"use client";

import { Select } from "@/components/ui";
import { setPatientStatusAction } from "../actions";

const STATUSES = [
  { value: "activo", label: "Activo" },
  { value: "inactivo", label: "Inactivo" },
  { value: "alta", label: "Alta" },
];

export function PatientStatusForm({
  patientId,
  status,
}: {
  patientId: string;
  status: string;
}) {
  return (
    <form action={setPatientStatusAction} className="card space-y-3">
      <h2 className="section-title">Estado del paciente</h2>
      <input type="hidden" name="id" value={patientId} />
      <Select label="Estado" name="status" options={STATUSES} defaultValue={status} />
      <button type="submit" className="btn-secondary w-full">
        Actualizar estado
      </button>
    </form>
  );
}
