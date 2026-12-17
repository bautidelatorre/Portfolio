// Hourly rate and service packages used to quote quickly from the CRM.
// Prices are hours × hourly rate. Edited in CRM → Ajustes.

// hours is the upper estimate; minHours (optional) the lower one. Bauti quotes
// ranges because the time depends on the product's complexity.
export type RatePackage = { id: string; name: string; nameEn: string; hours: number; minHours?: number };
export type Rates = { hourly: number; currency: string; packages: RatePackage[] };

export const DEFAULT_RATES: Rates = {
  hourly: 25,
  currency: "USD",
  packages: [
    { id: "render", name: "Render de producto (1 imagen)", nameEn: "Product render (1 image)", minHours: 1, hours: 3 },
    { id: "model", name: "Modelado 3D de un producto", nameEn: "3D model of one product", minHours: 3, hours: 6 },
    { id: "pack5", name: "Pack de 5 renders de catálogo", nameEn: "Pack of 5 catalogue renders", minHours: 6, hours: 12 },
    { id: "model-pack", name: "Modelado + 5 renders", nameEn: "3D model + 5 renders", minHours: 12, hours: 20 },
    { id: "design", name: "Diseño de producto/mueble (concepto a planos)", nameEn: "Product/furniture design (concept to drawings)", minHours: 40, hours: 45 },
  ],
};

// Single-value hours used before the ranges (2026-12-17). A package saved in
// Ajustes with exactly these hours and no range takes the new default range.
const OLD_HOURS: Record<string, number> = { render: 3, model: 6, pack5: 12, "model-pack": 16, design: 40 };

// Packages Bauti took out of the list (animation, 2026-12-17).
const RETIRED_PACKAGES = ["animation"];

export function withRanges(rates: Rates): Rates {
  return {
    ...rates,
    packages: rates.packages.filter((p) => !RETIRED_PACKAGES.includes(p.id)).map((p) => {
      const def = DEFAULT_RATES.packages.find((d) => d.id === p.id);
      if (!def || p.minHours != null || OLD_HOURS[p.id] !== p.hours) return p;
      return { ...p, minHours: def.minHours, hours: def.hours };
    }),
  };
}

export function minHoursOf(p: RatePackage) {
  return p.minHours != null && p.minHours < p.hours ? p.minHours : p.hours;
}

export function hoursLabel(p: RatePackage) {
  const lo = minHoursOf(p);
  return lo === p.hours ? `${p.hours} h` : `${lo}–${p.hours} h`;
}

export function priceRange(rates: Rates, lo: number, hi: number) {
  const a = packagePrice(rates, lo);
  const b = packagePrice(rates, hi);
  return a === b ? money(rates, b) : `${money(rates, a)}–${b.toLocaleString("en-US")}`;
}

export function packagePrice(rates: Rates, hours: number) {
  return Math.round(hours * rates.hourly);
}

export function money(rates: Rates, amount: number) {
  return `${rates.currency} ${amount.toLocaleString("en-US")}`;
}
