"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { AppointmentStatus, AppointmentType, Modality } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import {
  cancelAppointment,
  createAppointment,
  updateAppointment,
  type RecurrenceScope,
} from "@/server/agenda";
import { dateTime, number, offsets, text } from "@/lib/form";

export type FormState = { error?: string };

export async function createAppointmentAction(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const startsAt = dateTime(form, "startsAt");
  if (!startsAt) return { error: "Elige la fecha y la hora." };

  const months = number(form, "recurrenceMonths");
  let id: string;
  try {
    id = await createAppointment(user, {
      patientId: text(form, "patientId"),
      type: (text(form, "type") ?? "consulta_individual") as AppointmentType,
      title: text(form, "title"),
      startsAt,
      durationMin: number(form, "durationMin") ?? 60,
      location: text(form, "location"),
      modality: (text(form, "modality") ?? "presencial") as Modality,
      notes: text(form, "notes"),
      status: (text(form, "status") ?? "pendiente") as AppointmentStatus,
      reminderOffsets: offsets(form),
      recurrence: form.get("recurring") === "si" ? { weekly: true, months: months ?? 3 } : null,
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "No se pudo guardar la actividad." };
  }

  revalidatePath("/agenda");
  redirect(`/agenda/${id}`);
}

export async function updateAppointmentAction(
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  const startsAt = dateTime(form, "startsAt");
  if (!id || !startsAt) return { error: "Datos incompletos." };

  try {
    await updateAppointment(user, id, {
      startsAt,
      durationMin: number(form, "durationMin") ?? 60,
      location: text(form, "location"),
      modality: (text(form, "modality") ?? "presencial") as Modality,
      status: (text(form, "status") ?? "pendiente") as AppointmentStatus,
      notes: text(form, "notes"),
      scope: (text(form, "scope") ?? "solo_esta") as RecurrenceScope,
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "No se pudo actualizar la cita." };
  }

  revalidatePath("/agenda");
  revalidatePath(`/agenda/${id}`);
  return {};
}

export async function cancelAppointmentAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const id = String(form.get("id") ?? "");
  await cancelAppointment(user, id, (text(form, "scope") ?? "solo_esta") as RecurrenceScope);
  revalidatePath("/agenda");
  redirect("/agenda");
}
