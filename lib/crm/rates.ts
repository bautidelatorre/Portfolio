// Hourly rate and service packages used to quote quickly from the CRM.
// Prices are hours × hourly rate. Edited in CRM → Ajustes.

export type RatePackage = { id: string; name: string; nameEn: string; hours: number };
export type Rates = { hourly: number; currency: string; packages: RatePackage[] };

export const DEFAULT_RATES: Rates = {
  hourly: 25,
  currency: "USD",
  packages: [
    { id: "render", name: "Render de producto (1 imagen)", nameEn: "Product render (1 image)", hours: 3 },
    { id: "model", name: "Modelado 3D de un producto", nameEn: "3D model of one product", hours: 6 },
    { id: "pack5", name: "Pack de 5 renders de catálogo", nameEn: "Pack of 5 catalogue renders", hours: 12 },
    { id: "model-pack", name: "Modelado + 5 renders", nameEn: "3D model + 5 renders", hours: 16 },
    { id: "animation", name: "Animación de producto (15 s)", nameEn: "Product animation (15 s)", hours: 20 },
    { id: "design", name: "Diseño de producto/mueble (concepto a planos)", nameEn: "Product/furniture design (concept to drawings)", hours: 40 },
  ],
};

export function packagePrice(rates: Rates, hours: number) {
  return Math.round(hours * rates.hourly);
}

export function money(rates: Rates, amount: number) {
  return `${rates.currency} ${amount.toLocaleString("en-US")}`;
}
