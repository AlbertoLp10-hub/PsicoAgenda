"use client";

import { useState } from "react";

type FieldSpec = { name: string; label: string; type?: string };

/**
 * Grupo de campos repetibles (hijos, medicamentos…). Cada fila envía sus
 * valores como `prefijo[indice][campo]`.
 */
export function RepeatableGroup({
  prefix,
  addLabel,
  fields,
  initialRows = 0,
}: {
  prefix: string;
  addLabel: string;
  fields: FieldSpec[];
  initialRows?: number;
}) {
  const [rows, setRows] = useState<number[]>(
    Array.from({ length: initialRows }, (_, index) => index),
  );
  const [nextId, setNextId] = useState(initialRows);

  return (
    <div className="space-y-3">
      {rows.map((rowId, index) => (
        <div key={rowId} className="rounded-xl border border-[var(--border)] p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium text-[var(--muted)]">#{index + 1}</span>
            <button
              type="button"
              className="text-sm text-red-600"
              onClick={() => setRows((current) => current.filter((id) => id !== rowId))}
            >
              Quitar
            </button>
          </div>
          <div className="space-y-3">
            {fields.map((field) => (
              <label key={field.name} className="block">
                <span className="field-label">{field.label}</span>
                <input
                  className="field-input"
                  type={field.type ?? "text"}
                  name={`${prefix}[${rowId}][${field.name}]`}
                />
              </label>
            ))}
          </div>
        </div>
      ))}
      <button
        type="button"
        className="btn-secondary w-full"
        onClick={() => {
          setRows((current) => [...current, nextId]);
          setNextId((id) => id + 1);
        }}
      >
        {addLabel}
      </button>
    </div>
  );
}
