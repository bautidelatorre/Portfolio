"use client";

import { useState } from "react";
import { hoursLabel, minHoursOf, money, priceRange, type Rates } from "@/lib/crm/rates";
import { PRICE_NOTE_EN, PRICE_NOTE_ES } from "@/lib/studios/replies";

// Quick quote: pick packages and quantities (or loose hours) at the hourly rate.
export function QuoteCalculator({
  rates,
  language = "es",
  onInsert,
}: {
  rates: Rates;
  language?: string;
  onInsert?: (text: string) => void;
}) {
  const [qty, setQty] = useState<Record<string, number>>({});
  const [extraHours, setExtraHours] = useState(0);
  const es = language === "es";
  const lines = rates.packages
    .filter((p) => (qty[p.id] ?? 0) > 0)
    .map((p) => ({ p, n: qty[p.id]!, lo: minHoursOf(p) * qty[p.id]!, hours: p.hours * qty[p.id]! }));
  const lo = lines.reduce((a, l) => a + l.lo, 0) + extraHours;
  const hours = lines.reduce((a, l) => a + l.hours, 0) + extraHours;
  const total = priceRange(rates, lo, hours);
  const span = (a: number, b: number) => (a === b ? `${b} h` : `${a}–${b} h`);

  function text() {
    const rows = lines.map(
      (l) => `– ${l.n} × ${es ? l.p.name : l.p.nameEn}: ${span(l.lo, l.hours)} · ${priceRange(rates, l.lo, l.hours)}`
    );
    if (extraHours > 0)
      rows.push(`– ${es ? "Horas adicionales" : "Additional hours"} (${extraHours} h): ${priceRange(rates, extraHours, extraHours)}`);
    return [
      es ? `Presupuesto estimado (${money(rates, rates.hourly)} la hora):` : `Estimated quote (${money(rates, rates.hourly)} per hour):`,
      ...rows,
      `Total: ${total} (${span(lo, hours)})`,
      "",
      ...(es ? PRICE_NOTE_ES : PRICE_NOTE_EN),
    ].join("\n");
  }

  return (
    <div className="rounded-xl border border-border bg-white p-3 text-sm">
      <p className="font-medium">
        Cotizar rápido <span className="font-normal text-muted">· {money(rates, rates.hourly)} la hora</span>
      </p>
      <ul className="mt-2 space-y-1.5">
        {rates.packages.map((p) => (
          <li key={p.id} className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              value={qty[p.id] ?? 0}
              onChange={(e) => setQty({ ...qty, [p.id]: Math.max(0, Number(e.target.value)) })}
              className="w-14 rounded-md border border-border px-2 py-1 tabular-nums"
            />
            <span className="flex-1">{p.name}</span>
            <span className="text-muted tabular-nums">
              {hoursLabel(p)} · {priceRange(rates, minHoursOf(p), p.hours)}
            </span>
          </li>
        ))}
        <li className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            step={0.5}
            value={extraHours}
            onChange={(e) => setExtraHours(Math.max(0, Number(e.target.value)))}
            className="w-14 rounded-md border border-border px-2 py-1 tabular-nums"
          />
          <span className="flex-1">Horas sueltas</span>
        </li>
      </ul>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
        <span className="text-base font-semibold tabular-nums">
          {total} <span className="text-sm font-normal text-muted">· {span(lo, hours)}</span>
        </span>
        {onInsert && hours > 0 && (
          <button
            type="button"
            onClick={() => onInsert(text())}
            className="rounded-full bg-foreground px-3 py-1 text-xs font-medium text-background hover:opacity-85"
          >
            Agregar al mensaje
          </button>
        )}
      </div>
    </div>
  );
}
