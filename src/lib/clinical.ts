import type { ClinicalFlagType } from "@prisma/client";

export const CLINICAL_FLAGS: { type: ClinicalFlagType; label: string }[] = [
  { type: "depresion", label: "Depresión" },
  { type: "episodios_psicoticos", label: "Episodios psicóticos" },
  { type: "crisis_ansiedad", label: "Crisis de ansiedad" },
  { type: "crisis_panico", label: "Crisis de pánico" },
  { type: "ideacion_suicida", label: "Pensamientos o ideas suicidas" },
  { type: "intentos_suicidio", label: "Intentos de suicidio" },
  { type: "consumo_sustancias", label: "Consumo de sustancias" },
  { type: "recaidas", label: "Recaídas" },
];
