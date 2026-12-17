"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { StudioState } from "@/lib/crm/metrics";
import { formatWait } from "@/lib/crm/metrics";
import { markRejected, scheduleFollowUp } from "@/lib/actions/studios";
import { dayKey, fmtDay } from "@/lib/crm/time";
import { InterestBadge, StudioLink, URGENCY_BORDER, studioHref } from "./ui";

const DAY = 24 * 3_600_000;
const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];
const QUICK = [3, 7, 15];

// Day keys (YYYY-MM-DD, Córdoba) of 5 weeks starting this week's Monday.
function miniCalendarDays(now: number) {
  const today = dayKey(now);
  const weekday = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7;
  const start = new Date(`${today}T12:00:00Z`).getTime() - weekday * DAY;
  return Array.from({ length: 35 }, (_, i) => new Date(start + i * DAY).toISOString().slice(0, 10));
}

function addDays(now: number, days: number) {
  return dayKey(now + days * DAY);
}

function Recontact({
  state,
  now,
  defaultDays,
  onDone,
}: {
  state: StudioState;
  now: number;
  defaultDays: number;
  onDone: () => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [day, setDay] = useState(addDays(now, defaultDays));
  const recentlySent = !!state.lastOut && now - new Date(state.lastOut.sentAt).getTime() < 12 * 3_600_000;
  const [logContact, setLogContact] = useState(!recentlySent);
  const [error, setError] = useState<string | null>(null);
  const today = dayKey(now);
  const days = miniCalendarDays(now);

  return (
    <div className="mt-3 space-y-3 rounded-xl bg-black/[0.03] p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-muted">Próximo recontacto en</span>
        {QUICK.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDay(addDays(now, d))}
            className={`rounded-full border px-3 py-1 ${
              day === addDays(now, d) ? "border-foreground bg-foreground text-background" : "border-border bg-white hover:bg-black/5"
            }`}
          >
            {d} días
          </button>
        ))}
      </div>
      <div className="w-full max-w-xs">
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-muted">
          {WEEKDAYS.map((d, i) => (
            <div key={i}>{d}</div>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1 text-center text-xs">
          {days.map((d) => {
            const past = d <= today;
            const selected = d === day;
            return (
              <button
                key={d}
                type="button"
                disabled={past}
                onClick={() => setDay(d)}
                title={fmtDay(`${d}T12:00:00-03:00`)}
                className={`rounded-md py-1 tabular-nums ${
                  selected
                    ? "bg-violet-600 font-semibold text-white"
                    : past
                      ? "text-black/25"
                      : "bg-white hover:bg-violet-50"
                }`}
              >
                {Number(d.slice(8))}
              </button>
            );
          })}
        </div>
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={logContact} onChange={(e) => setLogContact(e.target.checked)} />
        {recentlySent
          ? "Registrar otro contacto hoy (tu último mail ya se detectó)"
          : "Ya lo recontacté hoy (por mail, teléfono o formulario)"}
      </label>
      {error && <p className="text-red-600">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              const r = await scheduleFollowUp(state.studio.id, `${day}T09:00:00-03:00`, logContact);
              if (r.error) setError(r.error);
              else onDone();
              router.refresh();
            })
          }
          className="rounded-full bg-foreground px-4 py-1.5 font-medium text-background hover:opacity-85 disabled:opacity-50"
        >
          Guardar · vuelve el {fmtDay(`${day}T12:00:00-03:00`)}
        </button>
        <button type="button" onClick={onDone} className="text-muted hover:text-foreground">
          Cancelar
        </button>
      </div>
    </div>
  );
}

export function FollowUp({
  states,
  now,
  followUpAfterDays,
}: {
  states: StudioState[];
  now: number;
  followUpAfterDays: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [openId, setOpenId] = useState<number | null>(null);

  const due = states
    .filter((s) => s.followUpDue)
    .sort((a, b) => a.followUpAt! - b.followUpAt!);
  const scheduled = states
    .filter((s) => s.awaitingThem && !s.followUpDue && s.followUpAt)
    .sort((a, b) => a.followUpAt! - b.followUpAt!);

  return (
    <div className="space-y-6 text-sm">
      <p className="text-muted">
        Estudios que contactaste y no respondieron. Aparecen acá a los {followUpAfterDays} días de tu último mail (lo
        cambiás en Ajustes) o en la fecha que elijas al recontactarlos. Si responden, salen solos.
      </p>

      <section>
        <h3 className="text-base font-semibold">Para recontactar hoy ({due.length})</h3>
        {due.length === 0 && <p className="mt-2 text-muted">No hay seguimientos pendientes. Ningún estudio quedó atrás.</p>}
        <ul className="mt-3 space-y-3">
          {due.map((s) => (
            <li
              key={s.studio.id}
              className={`rounded-xl border border-border border-l-4 bg-white p-4 ${URGENCY_BORDER[s.urgency]}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <StudioLink id={s.studio.id}>{s.studio.name}</StudioLink>
                <InterestBadge interest={s.studio.interest} />
                {s.studio.location && <span className="text-muted">· {s.studio.location}</span>}
              </div>
              <p className="mt-1 text-muted">
                Último mail {s.lastOut ? formatWait((now - new Date(s.lastOut.sentAt).getTime()) / 3_600_000) : "—"} ·{" "}
                {s.outsSinceReply} {s.outsSinceReply === 1 ? "contacto" : "contactos"} sin respuesta
                {s.followUpAt && now - s.followUpAt > DAY
                  ? ` · le tocaba hace ${Math.floor((now - s.followUpAt) / DAY)} días`
                  : ""}
              </p>
              {openId === s.studio.id ? (
                <Recontact
                  state={s}
                  now={now}
                  defaultDays={followUpAfterDays}
                  onDone={() => setOpenId(null)}
                />
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setOpenId(s.studio.id)}
                    className="rounded-full bg-foreground px-4 py-1.5 font-medium text-background hover:opacity-85"
                  >
                    Recontactar
                  </button>
                  <a href={studioHref(s.studio.id)} className="rounded-full border border-border px-4 py-1.5 hover:bg-black/5">
                    Escribir mail
                  </a>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      if (!confirm(`¿${s.studio.name} rechazó el servicio? Sale del seguimiento para siempre.`)) return;
                      startTransition(async () => {
                        const r = await markRejected(s.studio.id);
                        if (r.error) alert(r.error);
                        router.refresh();
                      });
                    }}
                    className="rounded-full border border-red-200 px-4 py-1.5 text-red-700 hover:bg-red-50"
                  >
                    Rechazó el servicio
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="text-base font-semibold">Programados ({scheduled.length})</h3>
        {scheduled.length === 0 ? (
          <p className="mt-2 text-muted">Ningún estudio esperando respuesta.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-white">
            {scheduled.map((s) => (
              <li key={s.studio.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5">
                <StudioLink id={s.studio.id}>{s.studio.name}</StudioLink>
                <InterestBadge interest={s.studio.interest} />
                <span className="ml-auto text-muted">Vuelve el {fmtDay(s.followUpAt!)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
