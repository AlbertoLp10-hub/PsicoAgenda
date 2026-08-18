"use client";

import { useActionState, useState } from "react";
import { ErrorText, Field, FormSection, Select, TextArea } from "@/components/ui";
import { ReminderPicker } from "@/components/ReminderPicker";
import { toLocalInputValue } from "@/lib/dates";
import { createSessionAction, type FormState } from "../actions";

const MODALITIES = [
  { value: "presencial", label: "Presencial" },
  { value: "videollamada", label: "Videollamada" },
];

export function SessionForm({
  patients,
  defaultPatientId,
  appointmentId,
}: {
  patients: { id: string; name: string }[];
  defaultPatientId?: string;
  appointmentId?: string;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createSessionAction,
    {},
  );
  const [scheduleNext, setScheduleNext] = useState(true);

  return (
    <form action={formAction} className="space-y-4">
      <ErrorText message={state.error} />
      {appointmentId && <input type="hidden" name="appointmentId" value={appointmentId} />}

      <FormSection title="Sesión">
        <label className="block">
          <span className="field-label">Paciente</span>
          <select
            className="field-input"
            name="patientId"
            defaultValue={defaultPatientId ?? ""}
            required
          >
            <option value="" disabled>
              Elige un paciente
            </option>
            {patients.map((patient) => (
              <option key={patient.id} value={patient.id}>
                {patient.name}
              </option>
            ))}
          </select>
        </label>
        <Field
          label="Fecha y hora"
          name="date"
          type="datetime-local"
          required
          defaultValue={toLocalInputValue(new Date())}
        />
        <Field label="Tema de la sesión" name="topic" required />
      </FormSection>

      <FormSection title="Contenido">
        <TextArea label="Qué se trabajó" name="whatWasWorked" />
        <TextArea label="Intervención o técnica" name="intervention" />
        <TextArea label="Respuesta del paciente" name="patientResponse" />
        <TextArea label="Tarea para el paciente" name="homework" rows={3} />
        <TextArea label="Dónde se quedó" name="whereItStopped" rows={3} />
        <TextArea label="Pendiente para la próxima sesión" name="pendingNext" rows={3} />
        <TextArea label="Observaciones" name="observations" rows={3} />
      </FormSection>

      <FormSection title="Próxima consulta">
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={scheduleNext}
            onChange={(event) => setScheduleNext(event.target.checked)}
            className="h-5 w-5"
          />
          <span>Programar la próxima consulta en la agenda</span>
        </label>
        {scheduleNext && (
          <>
            <Field label="Fecha y hora" name="nextStartsAt" type="datetime-local" />
            <Field label="Duración (minutos)" name="nextDurationMin" type="number" defaultValue={60} />
            <Select label="Modalidad" name="nextModality" options={MODALITIES} />
            <Field label="Lugar o liga" name="nextLocation" />
            <ReminderPicker />
          </>
        )}
      </FormSection>

      <button type="submit" className="btn-primary w-full" disabled={pending}>
        {pending ? "Guardando…" : "Guardar sesión"}
      </button>
    </form>
  );
}
