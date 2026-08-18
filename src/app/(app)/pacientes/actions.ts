"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ClinicalFlagType, FlagValue, ParentKind, PatientStatus } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import {
  createPatient,
  setPatientStatus,
  updateCurrentConsult,
  updatePersonalData,
} from "@/server/patients";
import { CLINICAL_FLAGS } from "@/lib/clinical";
import { number, repeatable, requiredText, text, yesNo } from "@/lib/form";

export type FormState = { error?: string };

function flagsFrom(form: FormData) {
  return CLINICAL_FLAGS.map(({ type }) => {
    const value = (text(form, `flag_${type}`) ?? "desconocido") as FlagValue;
    return {
      flagType: type as ClinicalFlagType,
      value,
      attemptsCount: number(form, `flag_${type}_attempts`),
      substanceType: text(form, `flag_${type}_substance`),
      frequency: text(form, `flag_${type}_frequency`),
      observations: text(form, `flag_${type}_observations`),
    };
  }).filter((flag) => flag.value !== "desconocido");
}

export async function createPatientAction(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  let id: string;

  try {
    id = await createPatient(user, {
      fullName: requiredText(form, "fullName", "Nombre completo"),
      ageManual: number(form, "ageManual"),
      address: text(form, "address"),
      phone: text(form, "phone"),
      email: text(form, "email"),
      occupation: text(form, "occupation"),
      emergencyContactName: text(form, "emergencyContactName"),
      emergencyContactPhone: text(form, "emergencyContactPhone"),
      hasPartner: yesNo(form, "hasPartner"),
      partnerName: text(form, "partnerName"),
      pastRelationships: text(form, "pastRelationships"),
      maritalStatus: text(form, "maritalStatus"),
      children: repeatable(form, "children").map((row) => ({
        name: row.name ?? "",
        age: row.age ? Number(row.age) : null,
      })),
      parents: (["padre", "madre"] as ParentKind[])
        .map((kind) => ({
          kind,
          name: text(form, `${kind}_name`),
          isAlive: form.get(`${kind}_alive`) !== "no",
          age: number(form, `${kind}_age`),
        }))
        .filter((parent) => parent.name !== null || parent.age !== null),
      hadPreviousTherapy: yesNo(form, "hadPreviousTherapy"),
      previousTherapyDetails: text(form, "previousTherapyDetails"),
      previousDiagnoses: text(form, "previousDiagnoses"),
      griefNotes: text(form, "griefNotes"),
      hadPsychiatricCare: yesNo(form, "hadPsychiatricCare"),
      psychiatricDetails: text(form, "psychiatricDetails"),
      pastReasons: text(form, "pastReasons"),
      medications: repeatable(form, "medications").map((row) => ({
        name: row.name ?? "",
        dose: row.dose || null,
        frequency: row.frequency || null,
        notes: row.notes || null,
      })),
      flags: flagsFrom(form),
      reasons: text(form, "reasons"),
      initialGoals: text(form, "initialGoals"),
      initialObservations: text(form, "initialObservations"),
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "No se pudo guardar el paciente." };
  }

  revalidatePath("/pacientes");
  redirect(`/pacientes/${id}`);
}

export async function updatePersonalDataAction(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");

  try {
    await updatePersonalData(user, id, {
      fullName: requiredText(form, "fullName", "Nombre completo"),
      ageManual: number(form, "ageManual"),
      address: text(form, "address"),
      phone: text(form, "phone"),
      email: text(form, "email"),
      occupation: text(form, "occupation"),
      emergencyContactName: text(form, "emergencyContactName"),
      emergencyContactPhone: text(form, "emergencyContactPhone"),
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "No se pudo actualizar." };
  }

  revalidatePath(`/pacientes/${id}`);
  return {};
}

export async function updateCurrentConsultAction(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");

  try {
    await updateCurrentConsult(user, id, {
      reasons: text(form, "reasons"),
      initialGoals: text(form, "initialGoals"),
      initialObservations: text(form, "initialObservations"),
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "No se pudo actualizar." };
  }

  revalidatePath(`/pacientes/${id}`);
  return {};
}

export async function setPatientStatusAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  await setPatientStatus(user, id, String(form.get("status") ?? "activo") as PatientStatus);
  revalidatePath(`/pacientes/${id}`);
  revalidatePath("/pacientes");
}
