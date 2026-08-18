"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Modality } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { createSession } from "@/server/sessions";
import { dateTime, number, offsets, requiredText, text } from "@/lib/form";

export type FormState = { error?: string };

export async function createSessionAction(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const patientId = text(form, "patientId");
  const date = dateTime(form, "date");
  if (!patientId) return { error: "Elige el paciente." };
  if (!date) return { error: "Elige la fecha de la sesión." };

  const nextStartsAt = dateTime(form, "nextStartsAt");
  let id: string;

  try {
    id = await createSession(user, {
      patientId,
      appointmentId: text(form, "appointmentId"),
      date,
      topic: requiredText(form, "topic", "Tema de la sesión"),
      whatWasWorked: text(form, "whatWasWorked"),
      intervention: text(form, "intervention"),
      patientResponse: text(form, "patientResponse"),
      homework: text(form, "homework"),
      whereItStopped: text(form, "whereItStopped"),
      pendingNext: text(form, "pendingNext"),
      observations: text(form, "observations"),
      nextAppointment: nextStartsAt
        ? {
            startsAt: nextStartsAt,
            durationMin: number(form, "nextDurationMin") ?? 60,
            modality: (text(form, "nextModality") ?? "presencial") as Modality,
            location: text(form, "nextLocation"),
            reminderOffsets: offsets(form),
          }
        : null,
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "No se pudo guardar la sesión." };
  }

  revalidatePath("/sesiones");
  revalidatePath("/agenda");
  revalidatePath(`/pacientes/${patientId}`);
  redirect(`/sesiones/${id}`);
}
