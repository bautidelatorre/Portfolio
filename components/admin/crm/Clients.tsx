"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ClientJobRow, ClientRow } from "@/lib/db/schema";
import { addJob, deleteJob, saveClient, setJobStatus, type ClientInput } from "@/lib/actions/clients";
import { money, type Rates } from "@/lib/crm/rates";
import { dayKey, fmtDay } from "@/lib/crm/time";
import { QuoteCalculator } from "./QuoteCalculator";

const field = "mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm";

const STATUS: Record<string, { label: string; style: string; next?: string; action?: string }> = {
  in_progress: { label: "En curso", style: "bg-sky-50 text-sky-700", next: "delivered", action: "Marcar entregado" },
  delivered: { label: "Entregado · falta facturar", style: "bg-yellow-50 text-yellow-800", next: "invoiced", action: "Marcar facturado" },
  invoiced: { label: "Facturado · falta cobrar", style: "bg-orange-50 text-orange-700", next: "paid", action: "Marcar cobrado" },
  paid: { label: "Cobrado", style: "bg-emerald-50 text-emerald-700" },
};

const amount = (j: ClientJobRow) => Math.round(j.hours * j.rate);

function ClientCard({
  client,
  jobs,
  rates,
  now,
}: {
  client: ClientRow;
  jobs: ClientJobRow[];
  rates: Rates;
  now: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [showPaid, setShowPaid] = useState(false);
  const [info, setInfo] = useState<ClientInput>({
    name: client.name,
    contact: client.contact,
    hourlyRate: client.hourlyRate,
    notes: client.notes,
    active: client.active,
  });
  const [job, setJob] = useState({ title: "", hours: 0, dueDate: "", notes: "" });
  const r: Rates = { ...rates, hourly: client.hourlyRate };

  const act = (fn: () => Promise<{ error?: string }>, after?: () => void) =>
    startTransition(async () => {
      setError(null);
      const res = await fn();
      if (res.error) setError(res.error);
      else after?.();
      router.refresh();
    });

  const sum = (s: string) => jobs.filter((j) => j.status === s).reduce((a, j) => a + amount(j), 0);
  const monthKey = dayKey(now).slice(0, 7);
  const paidMonth = jobs
    .filter((j) => j.status === "paid" && j.paidAt && dayKey(j.paidAt).startsWith(monthKey))
    .reduce((a, j) => a + amount(j), 0);
  const open = jobs.filter((j) => j.status !== "paid");
  const paid = jobs.filter((j) => j.status === "paid");
  const today = dayKey(now);

  return (
    <section className="rounded-2xl border border-border bg-white p-5 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">{client.name}</h3>
          <p className="text-muted">
            {client.contact || "Sin contacto cargado"} · {money(r, client.hourlyRate)} la hora
          </p>
          {client.notes && <p className="mt-1 max-w-xl">{client.notes}</p>}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setAdding((v) => !v)} className="rounded-full bg-foreground px-4 py-1.5 font-medium text-background hover:opacity-85">
            {adding ? "Cancelar" : "Nuevo trabajo"}
          </button>
          <button type="button" onClick={() => setEditing((v) => !v)} className="rounded-full border border-border px-4 py-1.5 hover:bg-black/5">
            Editar
          </button>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["En curso", sum("in_progress")],
          ["Entregado sin facturar", sum("delivered")],
          ["Facturado sin cobrar", sum("invoiced")],
          ["Cobrado este mes", paidMonth],
        ].map(([label, value]) => (
          <div key={label as string} className="rounded-xl bg-black/[0.03] p-3">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="text-lg font-semibold tabular-nums">{money(r, value as number)}</dd>
          </div>
        ))}
      </dl>

      {error && <p className="mt-3 rounded-lg bg-red-50 p-2 text-red-600">{error}</p>}

      {editing && (
        <form
          className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-border p-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            act(() => saveClient(client.id, info), () => setEditing(false));
          }}
        >
          <label className="block">Nombre<input value={info.name} onChange={(e) => setInfo({ ...info, name: e.target.value })} className={field} /></label>
          <label className="block">Contacto (mail)<input value={info.contact} onChange={(e) => setInfo({ ...info, contact: e.target.value })} className={field} /></label>
          <label className="block">Tarifa por hora ({rates.currency})<input type="number" min={1} value={info.hourlyRate} onChange={(e) => setInfo({ ...info, hourlyRate: Number(e.target.value) })} className={field} /></label>
          <label className="flex items-center gap-2 pt-6"><input type="checkbox" checked={info.active} onChange={(e) => setInfo({ ...info, active: e.target.checked })} />Cliente activo</label>
          <label className="block sm:col-span-2">Notas<textarea rows={2} value={info.notes} onChange={(e) => setInfo({ ...info, notes: e.target.value })} className={field} /></label>
          <div><button type="submit" disabled={isPending} className="rounded-full bg-foreground px-4 py-1.5 font-medium text-background disabled:opacity-50">Guardar</button></div>
        </form>
      )}

      {adding && (
        <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-border p-4 lg:grid-cols-[1fr_1fr]">
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              act(
                () => addJob(client.id, { ...job, rate: client.hourlyRate, dueDate: job.dueDate ? `${job.dueDate}T18:00:00-03:00` : null }),
                () => {
                  setAdding(false);
                  setJob({ title: "", hours: 0, dueDate: "", notes: "" });
                }
              );
            }}
          >
            <label className="block">Trabajo<input required value={job.title} onChange={(e) => setJob({ ...job, title: e.target.value })} placeholder="Ej: 5 renders silla X" className={field} /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">Horas<input type="number" min={0} step={0.5} value={job.hours} onChange={(e) => setJob({ ...job, hours: Number(e.target.value) })} className={field} /></label>
              <label className="block">Entrega<input type="date" value={job.dueDate} onChange={(e) => setJob({ ...job, dueDate: e.target.value })} className={field} /></label>
            </div>
            <p className="text-muted">Total: <strong className="text-foreground">{money(r, Math.round(job.hours * client.hourlyRate))}</strong></p>
            <label className="block">Notas<textarea rows={2} value={job.notes} onChange={(e) => setJob({ ...job, notes: e.target.value })} className={field} /></label>
            <button type="submit" disabled={isPending} className="rounded-full bg-foreground px-4 py-1.5 font-medium text-background disabled:opacity-50">Guardar trabajo</button>
          </form>
          <QuoteCalculator rates={r} />
        </div>
      )}

      <div className="mt-4">
        {open.length === 0 && <p className="text-muted">No hay trabajos abiertos.</p>}
        <ul className="divide-y divide-border">
          {open.map((j) => {
            const late = j.status === "in_progress" && j.dueDate && dayKey(j.dueDate) < today;
            const st = STATUS[j.status] ?? STATUS.in_progress!;
            return (
              <li key={j.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
                <span className="font-medium">{j.title}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs ${st.style}`}>{st.label}</span>
                <span className="text-muted tabular-nums">
                  {j.hours} h · {money(r, amount(j))}
                </span>
                {j.dueDate && (
                  <span className={late ? "font-medium text-red-600" : "text-muted"}>
                    {late ? "Atrasado · " : ""}entrega {fmtDay(j.dueDate)}
                  </span>
                )}
                <span className="ml-auto flex gap-2 text-xs">
                  {st.next && (
                    <button type="button" disabled={isPending} onClick={() => act(() => setJobStatus(j.id, st.next!))} className="rounded-full bg-foreground px-3 py-1 font-medium text-background disabled:opacity-50">
                      {st.action}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => confirm(`¿Borrar "${j.title}"?`) && act(() => deleteJob(j.id))}
                    className="text-red-600 hover:underline"
                  >
                    Borrar
                  </button>
                </span>
                {j.notes && <p className="w-full text-muted">{j.notes}</p>}
              </li>
            );
          })}
        </ul>
        {paid.length > 0 && (
          <button type="button" onClick={() => setShowPaid((v) => !v)} className="mt-2 text-xs text-muted underline">
            {showPaid ? "Ocultar" : "Ver"} {paid.length} trabajos cobrados
          </button>
        )}
        {showPaid && (
          <ul className="mt-2 divide-y divide-border text-muted">
            {paid.map((j) => (
              <li key={j.id} className="flex flex-wrap gap-3 py-2">
                <span>{j.title}</span>
                <span className="tabular-nums">{money(r, amount(j))}</span>
                {j.paidAt && <span>cobrado {fmtDay(j.paidAt)}</span>}
                <button type="button" onClick={() => act(() => setJobStatus(j.id, "invoiced"))} className="ml-auto text-xs underline">
                  Deshacer cobro
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function Clients({
  clients,
  jobs,
  rates,
  now,
}: {
  clients: ClientRow[];
  jobs: ClientJobRow[];
  rates: Rates;
  now: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const active = clients.filter((c) => c.active);
  const inactive = clients.filter((c) => !c.active);
  const pending = jobs.filter((j) => j.status === "delivered" || j.status === "invoiced").reduce((a, j) => a + amount(j), 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Clientes activos: {active.length} · Por facturar o cobrar: <strong className="text-foreground">{money(rates, pending)}</strong>
        </p>
        <div className="flex items-center gap-2 text-sm">
          {adding && (
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre del cliente" className="rounded-lg border border-border px-3 py-1.5" />
          )}
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              if (!adding) return setAdding(true);
              startTransition(async () => {
                await saveClient(null, { name, contact: "", hourlyRate: rates.hourly, notes: "", active: true });
                setAdding(false);
                setName("");
                router.refresh();
              });
            }}
            className="rounded-full bg-foreground px-4 py-1.5 font-medium text-background hover:opacity-85 disabled:opacity-50"
          >
            {adding ? "Guardar cliente" : "Agregar cliente"}
          </button>
        </div>
      </div>
      {[...active, ...inactive].map((c) => (
        <ClientCard key={c.id} client={c} jobs={jobs.filter((j) => j.clientId === c.id)} rates={rates} now={now} />
      ))}
    </div>
  );
}
