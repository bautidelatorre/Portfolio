"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveRates } from "@/lib/actions/studios";
import { minHoursOf, priceRange, type Rates } from "@/lib/crm/rates";

const cell = "w-full rounded-md border border-border px-2 py-1";

export function RatesEditor({ rates }: { rates: Rates }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [r, setR] = useState(rates);
  const [saved, setSaved] = useState<string | null>(null);
  const setPkg = (i: number, patch: Partial<Rates["packages"][number]>) =>
    setR({ ...r, packages: r.packages.map((p, j) => (j === i ? { ...p, ...patch } : p)) });

  return (
    <section className="rounded-2xl border border-border bg-white p-5 text-sm lg:col-span-2">
      <h3 className="text-base font-semibold">Tarifa y paquetes</h3>
      <p className="mt-1 text-muted">
        Se usan en el cotizador, en la plantilla “Pide precio” y como tarifa por defecto de los clientes. Precio = horas × tarifa. Poné horas mínimas y máximas para dar un rango según la complejidad.
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <label className="block">
          Tarifa por hora
          <input type="number" min={1} value={r.hourly} onChange={(e) => setR({ ...r, hourly: Number(e.target.value) })} className={`${cell} mt-1 w-28`} />
        </label>
        <label className="block">
          Moneda
          <input value={r.currency} onChange={(e) => setR({ ...r, currency: e.target.value })} className={`${cell} mt-1 w-24`} />
        </label>
      </div>
      <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[600px] text-left">
        <thead className="text-xs text-muted">
          <tr>
            <th className="pb-1">Paquete (español)</th>
            <th className="pb-1">En inglés</th>
            <th className="w-20 pb-1">Horas mín.</th>
            <th className="w-20 pb-1">Horas máx.</th>
            <th className="w-32 pb-1">Precio</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {r.packages.map((p, i) => (
            <tr key={p.id}>
              <td className="py-1 pr-2"><input value={p.name} onChange={(e) => setPkg(i, { name: e.target.value })} className={cell} /></td>
              <td className="py-1 pr-2"><input value={p.nameEn} onChange={(e) => setPkg(i, { nameEn: e.target.value })} className={cell} /></td>
              <td className="py-1 pr-2"><input type="number" min={0.5} step={0.5} value={minHoursOf(p)} onChange={(e) => setPkg(i, { minHours: Number(e.target.value) })} className={cell} /></td>
              <td className="py-1 pr-2"><input type="number" min={0.5} step={0.5} value={p.hours} onChange={(e) => setPkg(i, { hours: Number(e.target.value) })} className={cell} /></td>
              <td className="py-1 tabular-nums">{priceRange(r, minHoursOf(p), p.hours)}</td>
              <td className="py-1 text-right">
                <button type="button" onClick={() => setR({ ...r, packages: r.packages.filter((_, j) => j !== i) })} className="text-xs text-red-600 hover:underline">
                  Quitar
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setR({ ...r, packages: [...r.packages, { id: `p${r.packages.length}-${r.packages.length * 7}`, name: "", nameEn: "", hours: 1 }] })}
          className="rounded-full border border-border px-4 py-1.5 hover:bg-black/5"
        >
          Agregar paquete
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              const res = await saveRates(r);
              setSaved(res.error ? `Error: ${res.error}` : "Guardado ✓");
              router.refresh();
            })
          }
          className="rounded-full bg-foreground px-4 py-1.5 font-medium text-background hover:opacity-85 disabled:opacity-50"
        >
          Guardar tarifas
        </button>
        {saved && <span className="text-muted">{saved}</span>}
      </div>
    </section>
  );
}
