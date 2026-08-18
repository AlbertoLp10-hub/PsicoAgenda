"use client";

import { useActionState, useState } from "react";
import { ErrorText, Field, Select, TextArea } from "@/components/ui";
import { RepeatableGroup } from "@/components/RepeatableGroup";
import { YesNoField } from "@/components/YesNoField";
import { CLINICAL_FLAGS } from "@/lib/clinical";
import { createPatientAction, type FormState } from "../actions";

const STEPS = [
  "Datos personales",
  "Pareja e hijos",
  "Padres",
  "Antecedentes",
  "Situación clínica",
  "Motivo de consulta",
];

const MARITAL = [
  { value: "", label: "Sin especificar" },
  { value: "soltero", label: "Soltero(a)" },
  { value: "casado", label: "Casado(a)" },
  { value: "union_libre", label: "Unión libre" },
  { value: "separado", label: "Separado(a)" },
  { value: "divorciado", label: "Divorciado(a)" },
  { value: "viudo", label: "Viudo(a)" },
];

const FLAG_VALUES = [
  { value: "desconocido", label: "Sin dato" },
  { value: "si", label: "Sí" },
  { value: "no", label: "No" },
];

export function NewPatientForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createPatientAction,
    {},
  );
  const [step, setStep] = useState(0);
  const isLast = step === STEPS.length - 1;

  return (
    <form action={formAction} className="space-y-4">
      <ErrorText message={state.error} />

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4">
        {STEPS.map((label, index) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(index)}
            className={`badge whitespace-nowrap ${
              index === step ? "bg-[var(--primary)] text-white" : "bg-white text-[var(--muted)]"
            }`}
          >
            {index + 1}. {label}
          </button>
        ))}
      </div>

      <section className="card space-y-3" hidden={step !== 0}>
        <h2 className="section-title">Datos personales</h2>
        <Field label="Nombre completo" name="fullName" required />
        <Field label="Edad" name="ageManual" type="number" />
        <Field label="Teléfono" name="phone" type="tel" />
        <Field label="Correo" name="email" type="email" />
        <Field label="Dirección" name="address" />
        <Field label="Ocupación" name="occupation" />
        <Field label="Contacto de emergencia" name="emergencyContactName" />
        <Field label="Teléfono de emergencia" name="emergencyContactPhone" type="tel" />
      </section>

      <section className="card space-y-3" hidden={step !== 1}>
        <h2 className="section-title">Pareja e hijos</h2>
        <Select label="Estado civil" name="maritalStatus" options={MARITAL} />
        <YesNoField label="¿Tiene pareja?" name="hasPartner">
          <Field label="Nombre de la pareja" name="partnerName" />
        </YesNoField>
        <TextArea label="Relaciones anteriores relevantes" name="pastRelationships" rows={3} />
        <RepeatableGroup
          prefix="children"
          addLabel="+ Agregar hijo(a)"
          fields={[
            { name: "name", label: "Nombre" },
            { name: "age", label: "Edad", type: "number" },
          ]}
        />
      </section>

      <section className="card space-y-3" hidden={step !== 2}>
        <h2 className="section-title">Padres</h2>
        {(["padre", "madre"] as const).map((kind) => (
          <div key={kind} className="space-y-3 rounded-xl border border-[var(--border)] p-3">
            <p className="font-medium capitalize">{kind}</p>
            <Field label="Nombre" name={`${kind}_name`} />
            <Field label="Edad" name={`${kind}_age`} type="number" />
            <Select
              label="¿Vive?"
              name={`${kind}_alive`}
              options={[
                { value: "si", label: "Sí" },
                { value: "no", label: "No" },
              ]}
            />
          </div>
        ))}
      </section>

      <section className="card space-y-3" hidden={step !== 3}>
        <h2 className="section-title">Antecedentes psicológicos</h2>
        <YesNoField label="¿Ha tomado terapia antes?" name="hadPreviousTherapy">
          <TextArea label="¿Con quién y por cuánto tiempo?" name="previousTherapyDetails" rows={3} />
        </YesNoField>
        <YesNoField label="¿Ha tenido atención psiquiátrica?" name="hadPsychiatricCare">
          <TextArea label="Detalles" name="psychiatricDetails" rows={3} />
        </YesNoField>
        <TextArea label="Diagnósticos previos" name="previousDiagnoses" rows={3} />
        <TextArea label="Duelos o pérdidas" name="griefNotes" rows={3} />
        <TextArea label="Motivos de consulta anteriores" name="pastReasons" rows={3} />
        <div>
          <p className="field-label">Medicamentos</p>
          <RepeatableGroup
            prefix="medications"
            addLabel="+ Agregar medicamento"
            fields={[
              { name: "name", label: "Nombre" },
              { name: "dose", label: "Dosis" },
              { name: "frequency", label: "Frecuencia" },
              { name: "notes", label: "Notas" },
            ]}
          />
        </div>
      </section>

      <section className="card space-y-3" hidden={step !== 4}>
        <h2 className="section-title">Situaciones clínicas relevantes</h2>
        <p className="text-sm text-[var(--muted)]">
          Registra solo lo necesario para el seguimiento clínico.
        </p>
        {CLINICAL_FLAGS.map((flag) => (
          <div key={flag.type} className="space-y-2 rounded-xl border border-[var(--border)] p-3">
            <Select label={flag.label} name={`flag_${flag.type}`} options={FLAG_VALUES} />
            {flag.type === "intentos_suicidio" && (
              <Field label="Número de intentos" name={`flag_${flag.type}_attempts`} type="number" />
            )}
            {flag.type === "consumo_sustancias" && (
              <>
                <Field label="Sustancia" name={`flag_${flag.type}_substance`} />
                <Field label="Frecuencia" name={`flag_${flag.type}_frequency`} />
              </>
            )}
            <TextArea label="Observaciones" name={`flag_${flag.type}_observations`} rows={2} />
          </div>
        ))}
      </section>

      <section className="card space-y-3" hidden={step !== 5}>
        <h2 className="section-title">Motivo de consulta actual</h2>
        <TextArea label="Motivos" name="reasons" rows={4} />
        <TextArea label="Objetivos iniciales" name="initialGoals" rows={3} />
        <TextArea label="Observaciones iniciales" name="initialObservations" rows={3} />
      </section>

      <div className="flex gap-2">
        {step > 0 && (
          <button type="button" className="btn-secondary flex-1" onClick={() => setStep(step - 1)}>
            Anterior
          </button>
        )}
        {!isLast && (
          <button type="button" className="btn-secondary flex-1" onClick={() => setStep(step + 1)}>
            Siguiente
          </button>
        )}
        <button type="submit" className="btn-primary flex-1" disabled={pending}>
          {pending ? "Guardando…" : "Guardar paciente"}
        </button>
      </div>
    </form>
  );
}
