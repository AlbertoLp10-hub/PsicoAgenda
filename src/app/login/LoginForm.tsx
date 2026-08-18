"use client";

import { useActionState } from "react";
import { ErrorText, Field } from "@/components/ui";
import { loginAction, type LoginState } from "./actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(loginAction, {});

  return (
    <form action={formAction} className="card space-y-4">
      <ErrorText message={state.error} />
      <Field label="Correo" name="email" type="email" required placeholder="tucorreo@ejemplo.com" />
      <Field label="Contraseña" name="password" type="password" required />
      <button type="submit" className="btn-primary w-full" disabled={pending}>
        {pending ? "Entrando…" : "Iniciar sesión"}
      </button>
    </form>
  );
}
