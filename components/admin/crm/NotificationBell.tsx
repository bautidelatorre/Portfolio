"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { markNotificationsSeen, type CrmNotification } from "@/lib/actions/studios";
import { fmtDay, fmtTime, dayKey } from "@/lib/crm/time";

const KIND_STYLE: Record<CrmNotification["kind"], string> = {
  meeting: "bg-violet-600",
  schedule: "bg-red-600",
  reply: "bg-emerald-500",
  click: "bg-sky-500",
};

export function NotificationBell({ items, today }: { items: CrmNotification[]; today: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  // Only what is new since the bell was last opened counts; opening it clears
  // the counter (saved, so it stays cleared on the phone too).
  const [cleared, setCleared] = useState(false);
  const fresh = items.filter((i) => !i.seen && (i.kind !== "meeting" || dayKey(i.at) === today));
  const urgent = cleared ? 0 : fresh.length;
  const newIds = new Set(fresh.map((i) => i.id));

  function toggle() {
    setOpen((v) => !v);
    if (!open && fresh.length > 0) {
      setCleared(true);
      void markNotificationsSeen(items.map((i) => `${i.id}@${i.at}`));
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label="Notificaciones"
        className="relative rounded-full p-1.5 text-muted hover:bg-black/5 hover:text-foreground"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10.3 20a2 2 0 0 0 3.4 0" strokeLinecap="round" />
        </svg>
        {urgent > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-red-600 px-1 text-[10px] leading-4 font-medium text-white">
            {urgent}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-border bg-white p-2 text-sm shadow-xl">
          <p className="px-2 py-1 text-xs font-medium text-muted">Notificaciones</p>
          {items.length === 0 && <p className="px-2 py-3 text-muted">Nada pendiente por ahora ✓</p>}
          <ul className="max-h-96 overflow-y-auto">
            {items.map((n) => (
              <li key={n.id}>
                <Link
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className="flex gap-2 rounded-xl px-2 py-2 hover:bg-black/[0.04]"
                >
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${KIND_STYLE[n.kind]}`} />
                  <span className="min-w-0">
                    <span className="block font-medium">
                      {newIds.has(n.id) && (
                        <span className="mr-1.5 rounded-full bg-red-600 px-1.5 py-px align-middle text-[10px] font-medium text-white">
                          Nuevo
                        </span>
                      )}
                      {n.kind === "meeting" &&
                        `${dayKey(n.at) === today ? "Hoy" : fmtDay(n.at)} ${fmtTime(n.at)} h · `}
                      {n.title}
                    </span>
                    {n.detail && <span className="block truncate text-xs text-muted">{n.detail}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/admin/studios?tab=calendario"
            onClick={() => setOpen(false)}
            className="mt-1 block rounded-xl px-2 py-2 text-center text-xs text-muted hover:bg-black/[0.04]"
          >
            Ver calendario
          </Link>
        </div>
      )}
    </div>
  );
}
