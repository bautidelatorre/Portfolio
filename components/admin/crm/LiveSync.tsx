"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { syncNow } from "@/lib/actions/studios";

// Keeps the CRM in sync with Gmail while the page is open (every minute).
export function LiveSync({ connected, lastSync }: { connected: boolean; lastSync: string | null }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const busy = useRef(false);

  useEffect(() => {
    if (!connected) return;
    const run = (force: boolean) => {
      if (busy.current) return;
      busy.current = true;
      startTransition(async () => {
        const result = await syncNow(force);
        busy.current = false;
        setError(result.error ?? null);
        if (!result.skipped) router.refresh();
      });
    };
    run(false);
    const id = setInterval(() => run(false), 60_000);
    const tick = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      clearInterval(id);
      clearInterval(tick);
    };
  }, [connected, router]);

  if (!connected) return null;
  const ago = lastSync ? Math.max(0, Math.round((now - new Date(lastSync).getTime()) / 60_000)) : null;

  return (
    <div className="flex items-center gap-2 text-xs text-muted">
      <span className={`h-2 w-2 rounded-full ${error ? "bg-red-500" : "bg-emerald-500"} ${isPending ? "animate-pulse" : ""}`} />
      {error
        ? `Error con Gmail: ${error.slice(0, 80)}`
        : isPending
          ? "Sincronizando con Gmail…"
          : ago === null
            ? "Gmail conectado"
            : `Gmail sincronizado ${ago < 1 ? "recién" : `hace ${ago} min`}`}
      <button
        type="button"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            const r = await syncNow(true);
            setError(r.error ?? null);
            router.refresh();
          })
        }
        className="underline hover:text-foreground disabled:opacity-50"
      >
        Actualizar
      </button>
    </div>
  );
}
