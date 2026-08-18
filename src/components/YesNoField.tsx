"use client";

import { useState, type ReactNode } from "react";
import clsx from "clsx";

export function YesNoField({
  label,
  name,
  defaultValue = false,
  children,
}: {
  label: string;
  name: string;
  defaultValue?: boolean;
  /** Campos que solo se muestran cuando la respuesta es "Sí". */
  children?: ReactNode;
}) {
  const [value, setValue] = useState(defaultValue);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-base">{label}</span>
        <div className="flex overflow-hidden rounded-xl border border-[var(--border)]">
          {[
            { v: true, label: "Sí" },
            { v: false, label: "No" },
          ].map((option) => (
            <button
              key={option.label}
              type="button"
              onClick={() => setValue(option.v)}
              className={clsx(
                "min-h-[44px] px-5 text-sm font-medium",
                value === option.v
                  ? "bg-[var(--primary)] text-white"
                  : "bg-white text-[var(--muted)]",
              )}
              aria-pressed={value === option.v}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <input type="hidden" name={name} value={value ? "si" : "no"} />
      {value && children && <div className="space-y-3">{children}</div>}
    </div>
  );
}
