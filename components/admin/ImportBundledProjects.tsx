"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { importBundledProjects } from "@/lib/actions/projects";

export function ImportBundledProjects({
  pendingTitles,
  outdatedTitles = [],
  disabled = false,
}: {
  pendingTitles: string[];
  outdatedTitles?: string[];
  disabled?: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const hasWork = pendingTitles.length > 0 || outdatedTitles.length > 0;
  if (!hasWork && !message) return null;

  function handleImport() {
    setMessage(null);
    startTransition(async () => {
      const result = await importBundledProjects();
      if (result.error) setMessage(`Error: ${result.error}`);
      else
        setMessage(
          `Listo: ${result.added} proyecto(s) cargado(s), ${result.updated} actualizado(s).`
        );
      router.refresh();
    });
  }

  return (
    <div className="mt-6 rounded-xl border border-black/10 bg-black/[0.03] p-4 text-sm">
      {hasWork ? (
        <>
          {pendingTitles.length > 0 && (
            <>
              <p className="font-medium">
                Hay {pendingTitles.length} proyecto(s) de Behance listos para cargar:
              </p>
              <ul className="mt-2 list-disc pl-5 text-muted">
                {pendingTitles.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </>
          )}
          {outdatedTitles.length > 0 && (
            <>
              <p className="mt-2 font-medium">Hay una versión nueva de las imágenes de:</p>
              <ul className="mt-2 list-disc pl-5 text-muted">
                {outdatedTitles.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </>
          )}
          <button
            type="button"
            onClick={handleImport}
            disabled={isPending || disabled}
            className="mt-3 rounded-full bg-foreground px-5 py-2 font-medium text-background transition hover:opacity-85 disabled:opacity-50"
          >
            {isPending
              ? "Cargando…"
              : pendingTitles.length > 0
                ? "Cargar proyectos de Behance"
                : "Actualizar proyectos de Behance"}
          </button>
          {disabled && (
            <p className="mt-2 text-muted">
              Esto es una preview: cargalos desde la web oficial cuando esté publicada.
            </p>
          )}
        </>
      ) : null}
      {message && <p className="mt-2">{message}</p>}
    </div>
  );
}
