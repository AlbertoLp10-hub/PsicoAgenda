"use client";

import { useEffect, useRef, useState } from "react";
import { logoutAction } from "@/app/(app)/actions";

const WARNING_MS = 30_000;

/**
 * Bloqueo automático por inactividad: oculta el contenido y cierra la sesión
 * para que la información clínica no quede visible en un equipo desatendido.
 */
export function IdleLock({ minutes }: { minutes: number }) {
  const [warning, setWarning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lockTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const limit = Math.max(1, minutes) * 60_000;

    const reset = () => {
      setWarning(false);
      if (timer.current) clearTimeout(timer.current);
      if (lockTimer.current) clearTimeout(lockTimer.current);
      timer.current = setTimeout(() => {
        setWarning(true);
        lockTimer.current = setTimeout(() => void logoutAction(), WARNING_MS);
      }, limit - WARNING_MS);
    };

    const events = ["pointerdown", "keydown", "scroll", "visibilitychange"];
    events.forEach((event) => window.addEventListener(event, reset, { passive: true }));
    reset();

    return () => {
      events.forEach((event) => window.removeEventListener(event, reset));
      if (timer.current) clearTimeout(timer.current);
      if (lockTimer.current) clearTimeout(lockTimer.current);
    };
  }, [minutes]);

  if (!warning) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--background)]/95 p-6 backdrop-blur">
      <div className="card max-w-sm text-center">
        <p className="text-lg font-semibold">Sesión a punto de bloquearse</p>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Por seguridad, cerraremos la sesión por inactividad. Toca la pantalla para continuar.
        </p>
      </div>
    </div>
  );
}
