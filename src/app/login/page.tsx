import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/");

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 p-6">
      <div className="text-center">
        <h1 className="text-3xl font-semibold text-[var(--primary)]">PsicoAgenda</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Tu consulta organizada desde el celular.
        </p>
      </div>
      <LoginForm />
      <p className="text-center text-xs text-[var(--muted)]">
        La información clínica está cifrada y los accesos quedan registrados.
      </p>
    </main>
  );
}
