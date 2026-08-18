"use client";

import { useActionState, useState } from "react";
import { ErrorText, Field, FormSection, Select, TextArea } from "@/components/ui";
import { ReminderPicker } from "@/components/ReminderPicker";
import { createAppointmentAction, type FormState } from "../actions";

const TYPES = [
  { value: "consulta_individual", label: "Consulta individual" },
  { value: "terapia_pareja", label: "Terapia de pareja" },
  { value: "terapia_familiar", label: "Terapia familiar" },
  { value: "evaluacion", label: "Evaluación" },
  { value: "taller", label: "Taller" },
  { value: "curso", label: "Curso" },
  { value: "videollamada", label: "Videollamada" },
  { value: "otro", label: "Otro" },
];

const MODALITIES = [
  { value: "presencial", label: "Presencial" },
  { value: "videollamada", label: "Videollamada" },
];

const STATUSES = [
  { value: "pendiente", label: "Pendiente" },
  { value: "confirmada", label: "Confirmada" },
];

export function AppointmentForm({
  patients,
  defaultPatientId,
  defaultDate,
}: {
  patients: { id: string; name: string }[];
  defaultPatientId?: string;
  defaultDate?: string;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createAppointmentAction,
    {},
  );
  const [recurring, setRecurring] = useState(false);

  return (
    <form action={formAction} className="space-y-4">
      <ErrorText message={state.error} />

      <FormSection title="Actividad">
        <Select label="Tipo" name="type" options={TYPES} />
        <label className="block">
          <span className="field-label">Paciente</span>
          <select className="field-input" name="patientId" defaultValue={defaultPatientId ?? ""}>
            <option value="">Sin paciente (taller, curso, otro)</option>
            {patients.map((patient) => (
              <option key={patient.id} value={patient.id}>
                {patient.name}
              </option>
            ))}
          </select>
        </label>
        <Field label="Título (opcional)" name="title" placeholder="Taller de manejo de ansiedad" />
      </FormSection>

      <FormSection title="Fecha y lugar">
        <Field
          label="Fecha y hora"
          name="startsAt"
          type="datetime-local"
          required
          defaultValue={defaultDate}
        />
        <Field label="Duración (minutos)" name="durationMin" type="number" defaultValue={60} />
        <Select label="Modalidad" name="modality" options={MODALITIES} />
        <Field label="Lugar o liga" name="location" placeholder="Consultorio 2" />
        <Select label="Estado" name="status" options={STATUSES} />
        <TextArea label="Notas" name="notes" rows={3} />
      </FormSection>

      <FormSection title="Repetición">
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            name="recurring"
            value="si"
            checked={recurring}
            onChange={(event) => setRecurring(event.target.checked)}
            className="h-5 w-5"
          />
          <span>Repetir cada semana a la misma hora</span>
        </label>
        {recurring && (
          <Field label="Durante cuántos meses" name="recurrenceMonths" type="number" defaultValue={3} />
        )}
      </FormSection>

      <FormSection title="Recordatorios">
        <ReminderPicker />
      </FormSection>

      <button type="submit" className="btn-primary w-full" disabled={pending}>
        {pending ? "Guardando…" : "Guardar actividad"}
      </button>
    </form>
  );
}
