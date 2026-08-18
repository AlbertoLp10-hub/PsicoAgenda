"use client";

import { useActionState, useState } from "react";
import { ErrorText, Field, FormSection, Select, TextArea } from "@/components/ui";
import { toLocalInputValue } from "@/lib/dates";
import {
  cancelAppointmentAction,
  updateAppointmentAction,
  type FormState,
} from "../actions";

const MODALITIES = [
  { value: "presencial", label: "Presencial" },
  { value: "videollamada", label: "Videollamada" },
];

const STATUSES = [
  { value: "pendiente", label: "Pendiente" },
  { value: "confirmada", label: "Confirmada" },
  { value: "realizada", label: "Realizada" },
  { value: "no_asistio", label: "No asistió" },
  { value: "cancelada", label: "Cancelada" },
];

const SCOPES = [
  { value: "solo_esta", label: "Solo esta sesión" },
  { value: "esta_y_siguientes", label: "Esta y las siguientes" },
  { value: "toda_la_serie", label: "Toda la serie" },
];

export function EditAppointmentForm({
  appointment,
}: {
  appointment: {
    id: string;
    startsAt: string;
    durationMin: number;
    location: string | null;
    modality: string;
    status: string;
    notes: string | null;
    isRecurring: boolean;
  };
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    updateAppointmentAction,
    {},
  );
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button type="button" className="btn-secondary w-full" onClick={() => setOpen(true)}>
        Editar cita
      </button>
    );
  }

  return (
    <div className="space-y-3">
      <form action={formAction} className="space-y-4">
        <ErrorText message={state.error} />
        <input type="hidden" name="id" value={appointment.id} />
        <FormSection title="Editar cita">
          <Field
            label="Fecha y hora"
            name="startsAt"
            type="datetime-local"
            defaultValue={toLocalInputValue(new Date(appointment.startsAt))}
            required
          />
          <Field
            label="Duración (minutos)"
            name="durationMin"
            type="number"
            defaultValue={appointment.durationMin}
          />
          <Select
            label="Modalidad"
            name="modality"
            options={MODALITIES}
            defaultValue={appointment.modality}
          />
          <Select
            label="Estado"
            name="status"
            options={STATUSES}
            defaultValue={appointment.status}
          />
          <Field label="Lugar" name="location" defaultValue={appointment.location} />
          <TextArea label="Notas" name="notes" rows={3} defaultValue={appointment.notes} />
          {appointment.isRecurring && (
            <Select label="Aplicar cambios a" name="scope" options={SCOPES} />
          )}
        </FormSection>
        <button type="submit" className="btn-primary w-full" disabled={pending}>
          {pending ? "Guardando…" : "Guardar cambios"}
        </button>
      </form>

      <form action={cancelAppointmentAction}>
        <input type="hidden" name="id" value={appointment.id} />
        {appointment.isRecurring && (
          <Select label="Cancelar" name="scope" options={SCOPES} />
        )}
        <button type="submit" className="btn-danger mt-2 w-full">
          Cancelar cita
        </button>
      </form>
    </div>
  );
}
