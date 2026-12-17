"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { StudioRow } from "@/lib/db/schema";
import type { CalendarMeeting } from "@/lib/crm/calendar";
import { createMeeting, deleteMeeting } from "@/lib/actions/studios";
import { isEmail } from "@/lib/studios/templates";
import {
  dayKey,
  fmtDay,
  fmtTime,
  fromLocalInput,
  googleCalendarHref,
  toLocalInput,
} from "@/lib/crm/time";

const field = "mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm";
const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function defaultStart(studio: StudioRow | undefined, now: number) {
  const proposed = studio?.proposedMeeting ? new Date(studio.proposedMeeting) : null;
  if (proposed && proposed.getTime() > now) return toLocalInput(proposed);
  return `${dayKey(now + 24 * 3_600_000)}T10:00`;
}

export function Calendar({
  meetings,
  studios,
  prefillStudioId,
  now,
  meetMode,
}: {
  meetings: CalendarMeeting[];
  studios: StudioRow[];
  prefillStudioId?: number;
  now: number;
  meetMode: "none" | "reconnect" | "ready";
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const prefill = studios.find((s) => s.id === prefillStudioId);
  const [open, setOpen] = useState(!!prefill);
  const [form, setForm] = useState(() => ({
    studioId: prefill?.id ?? null,
    title: prefill ? `Reunión con ${prefill.name}` : "",
    start: defaultStart(prefill, now),
    durationMin: 30,
    link: "",
    notes: prefill?.interestSummary ?? "",
    autoMeet: meetMode === "ready",
    invite: false,
  }));
  const selected = studios.find((s) => s.id === form.studioId);
  const studioEmail = selected && isEmail(selected.contact.trim()) ? selected.contact.trim() : "";
  const [month, setMonth] = useState(() => dayKey(now).slice(0, 7)); // YYYY-MM

  const names = useMemo(() => new Map(studios.map((s) => [s.id, s.name])), [studios]);
  const byDay = useMemo(() => {
    const map = new Map<string, CalendarMeeting[]>();
    for (const m of meetings) {
      const k = dayKey(m.startsAt);
      map.set(k, [...(map.get(k) ?? []), m]);
    }
    return map;
  }, [meetings]);

  const upcoming = meetings.filter((m) => new Date(m.startsAt).getTime() > now - 2 * 3_600_000);
  const upcomingDays = [...new Set(upcoming.map((m) => dayKey(m.startsAt)))].sort();
  const today = dayKey(now);

  // Month grid
  const [y, mo] = month.split("-").map(Number) as [number, number];
  const first = new Date(Date.UTC(y, mo - 1, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((offset + daysInMonth) / 7) * 7 }, (_, i) => {
    const d = i - offset + 1;
    return d >= 1 && d <= daysInMonth ? `${month}-${String(d).padStart(2, "0")}` : null;
  });
  const shiftMonth = (delta: number) => {
    const d = new Date(Date.UTC(y, mo - 1 + delta, 1));
    setMonth(d.toISOString().slice(0, 7));
  };
  const monthLabel = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" }).format(first);

  function pickStudio(id: number | null) {
    const s = studios.find((x) => x.id === id);
    setForm((f) => ({
      ...f,
      studioId: id,
      title: s ? `Reunión con ${s.name}` : f.title,
      start: s ? defaultStart(s, now) : f.start,
      notes: s?.interestSummary ?? f.notes,
    }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const r = await createMeeting({
        studioId: form.studioId,
        title: form.title,
        startsAt: fromLocalInput(form.start).toISOString(),
        durationMin: form.durationMin,
        link: form.link,
        notes: form.notes,
        autoMeet: form.autoMeet,
        invite: form.autoMeet && form.invite && !!studioEmail,
      });
      if (r.error) setError(r.error);
      else {
        setOpen(false);
        router.replace("/admin/studios?tab=calendario");
      }
      router.refresh();
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold">Próximas reuniones</h3>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="rounded-full bg-foreground px-4 py-1.5 text-sm font-medium text-background hover:opacity-85"
          >
            {open ? "Cancelar" : "Agendar reunión"}
          </button>
        </div>

        {open && (
          <form onSubmit={submit} className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-white p-4 text-sm sm:grid-cols-2">
            {error && <p className="rounded-lg bg-red-50 p-2 text-red-600 sm:col-span-2">{error}</p>}
            {prefill?.proposedMeeting && (
              <p className="rounded-lg bg-violet-50 p-2 text-violet-800 sm:col-span-2">
                {prefill.name} propuso este horario en su mail; revisalo antes de guardar.
              </p>
            )}
            <label className="block sm:col-span-2">
              Estudio
              <select
                value={form.studioId ?? ""}
                onChange={(e) => pickStudio(e.target.value ? Number(e.target.value) : null)}
                className={field}
              >
                <option value="">Sin estudio</option>
                {studios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block sm:col-span-2">
              Título
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={field} />
            </label>
            <label className="block">
              Día y hora (hora de Córdoba)
              <input
                type="datetime-local"
                required
                value={form.start}
                onChange={(e) => setForm({ ...form, start: e.target.value })}
                className={field}
              />
            </label>
            <label className="block">
              Duración (minutos)
              <input
                type="number"
                min={5}
                step={5}
                value={form.durationMin}
                onChange={(e) => setForm({ ...form, durationMin: Number(e.target.value) })}
                className={field}
              />
            </label>
            <div className="space-y-2 rounded-lg bg-black/[0.03] p-3 sm:col-span-2">
              {meetMode === "ready" ? (
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.autoMeet}
                    onChange={(e) => setForm({ ...form, autoMeet: e.target.checked })}
                  />
                  Crear link de Google Meet automático (y el evento en tu Google Calendar)
                </label>
              ) : (
                <p className="text-yellow-900">
                  Para crear links de Google Meet automáticos falta el permiso de Calendar.{" "}
                  <a href="/api/gmail/connect" className="font-medium underline">
                    {meetMode === "none" ? "Conectar Gmail" : "Reconectar Gmail"}
                  </a>
                </p>
              )}
              {form.autoMeet && meetMode === "ready" && (
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    disabled={!studioEmail}
                    checked={form.invite && !!studioEmail}
                    onChange={(e) => setForm({ ...form, invite: e.target.checked })}
                  />
                  {studioEmail
                    ? `Enviar la invitación a ${studioEmail}`
                    : "Enviar la invitación al estudio (no tiene mail cargado)"}
                </label>
              )}
              {!(form.autoMeet && meetMode === "ready") && (
                <label className="block">
                  Link de la llamada (Meet, Zoom…)
                  <input value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} className={field} />
                </label>
              )}
            </div>
            <label className="block sm:col-span-2">
              Notas
              <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={field} />
            </label>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={isPending}
                className="rounded-full bg-foreground px-5 py-2 font-medium text-background hover:opacity-85 disabled:opacity-50"
              >
                Guardar reunión
              </button>
            </div>
          </form>
        )}

        {upcomingDays.length === 0 && <p className="text-sm text-muted">No hay reuniones agendadas.</p>}
        {upcomingDays.map((day) => (
          <div key={day}>
            <p className={`text-sm font-medium ${day === today ? "text-violet-700" : "text-muted"}`}>
              {day === today ? "Hoy · " : ""}
              {fmtDay(`${day}T12:00:00-03:00`)}
            </p>
            <ul className="mt-2 space-y-2">
              {byDay.get(day)!.map((m) => (
                <li key={m.id} className="rounded-xl border border-border border-l-4 border-l-violet-600 bg-white p-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold tabular-nums">{fmtTime(m.startsAt)} h</span>
                    <span className="font-medium">{m.title}</span>
                    {m.studioId && <span className="text-muted">· {names.get(m.studioId)}</span>}
                    <span className="text-muted">· {m.durationMin} min</span>
                    {m.external && (
                      <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] text-sky-700">Google Calendar</span>
                    )}
                  </div>
                  {m.notes && <p className="mt-1 text-muted">{m.notes}</p>}
                  <div className="mt-2 flex flex-wrap gap-3 text-xs">
                    {m.link && (
                      <a href={m.link} target="_blank" rel="noreferrer" className="font-medium text-violet-700 underline">
                        {m.link.includes("meet.google.com") ? "Entrar a Google Meet" : "Entrar a la llamada"}
                      </a>
                    )}
                    {m.external ? (
                      m.htmlLink && (
                        <a href={m.htmlLink} target="_blank" rel="noreferrer" className="underline">
                          Abrir en Google Calendar
                        </a>
                      )
                    ) : m.googleEventId ? (
                      <span className="text-muted">Ya está en tu Google Calendar</span>
                    ) : (
                      <a href={googleCalendarHref(m)} target="_blank" rel="noreferrer" className="underline">
                        Agregar a Google Calendar
                      </a>
                    )}
                    {!m.external && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!confirm(m.googleEventId ? "¿Borrar esta reunión? También se borra de Google Calendar." : "¿Borrar esta reunión?")) return;
                        startTransition(async () => {
                          const r = await deleteMeeting(m.id);
                          if (r.error) alert(r.error);
                          router.refresh();
                        });
                      }}
                      className="text-red-600 hover:underline"
                    >
                      Borrar
                    </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-border bg-white p-4">
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => shiftMonth(-1)} className="rounded-full px-3 py-1 hover:bg-black/5">
            ←
          </button>
          <h3 className="font-semibold">{monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)}</h3>
          <button type="button" onClick={() => shiftMonth(1)} className="rounded-full px-3 py-1 hover:bg-black/5">
            →
          </button>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs text-muted">
          {WEEKDAYS.map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {cells.map((day, i) => {
            const list = day ? byDay.get(day) ?? [] : [];
            return (
              <div
                key={i}
                className={`min-h-20 rounded-lg p-1.5 text-xs ${
                  !day ? "" : day === today ? "bg-violet-50 ring-1 ring-violet-300" : "bg-black/[0.03]"
                }`}
              >
                {day && <div className="font-medium">{Number(day.slice(8))}</div>}
                {list.slice(0, 3).map((m) => (
                  <div key={m.id} className="mt-0.5 truncate rounded bg-violet-600 px-1 text-[10px] text-white" title={m.title}>
                    {fmtTime(m.startsAt)} {m.studioId ? names.get(m.studioId) : m.title}
                  </div>
                ))}
                {list.length > 3 && <div className="text-[10px] text-muted">+{list.length - 3}</div>}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
