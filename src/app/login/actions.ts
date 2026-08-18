"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { login } from "@/lib/auth";

export type LoginState = { error?: string };

export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Escribe tu correo y contraseña." };

  const headerList = await headers();
  const result = await login(email, password, {
    ip: headerList.get("x-forwarded-for")?.split(",")[0]?.trim(),
    userAgent: headerList.get("user-agent") ?? undefined,
  });

  if (!result.ok) return { error: result.error };
  redirect("/");
}
