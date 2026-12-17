// Studios Bauti contacted before the CRM existed and that answered (found in
// his Gmail on 2026-12-17). They are added once to the CRM; the Gmail sync
// then pulls the full conversation (last 12 months) for each one.
export type RepliedStudio = {
  name: string;
  location: string;
  language: "es" | "en";
  priority: number;
  services: string;
  whatTheyDo: string;
  contact: string;
  interest: "meeting" | "high" | "medium" | "low" | "none";
  interestSummary: string;
  notes: string;
  lastContactAt: string;
};

export const REPLIED_STUDIOS: RepliedStudio[] = [
  {
    name: "Estudio 3dBs",
    location: "Malgrat de Mar (Barcelona), España",
    language: "es",
    priority: 1,
    services: "A,B,C",
    whatTheyDo: "Estudio de visualización 3D de producto e industria.",
    contact: "hola@estudio3dbs.com",
    interest: "high",
    interestSummary:
      "Le gustó tu portfolio y te tiene en cuenta para picos de trabajo. Te pidió tarifas orientativas por imagen o por proyecto (pendiente de contestar).",
    notes: "Portfolio actualizado: equipo@estudio3dbs.com. Respondió el 15/12/2026.",
    lastContactAt: "2026-12-15T10:29:20Z",
  },
  {
    name: "NIXUS",
    location: "Países Bajos",
    language: "en",
    priority: 1,
    services: "A,B",
    whatTheyDo: "Marca de equipamiento deportivo.",
    contact: "jraithel@nixussports.com",
    interest: "high",
    interestSummary: "Hubo reunión de presentación por Teams con Joep Raithel (6/11/2026).",
    notes: "Contacto: Joep Raithel.",
    lastContactAt: "2026-11-06T15:23:15Z",
  },
  {
    name: "Sprout Studios",
    location: "EE.UU.",
    language: "en",
    priority: 1,
    services: "B,C,D",
    whatTheyDo: "Estudio de diseño de producto.",
    contact: "adam@sprout.cc",
    interest: "medium",
    interestSummary:
      "Reunión el 29/9 con Adam Gray y Rich Orsini. Por ahora sin proyecto; el 20/10 les dijiste que te encantaría trabajar cuando surja uno.",
    notes: "Contactos: Adam Gray, Rich Orsini (rich@sprout.cc).",
    lastContactAt: "2026-10-20T14:50:11Z",
  },
  {
    name: "Social Studio",
    location: "Francia",
    language: "en",
    priority: 2,
    services: "A",
    whatTheyDo: "Estudio de diseño (renders de hotel para Art Basel).",
    contact: "shubhangi@socialstudio.fr",
    interest: "medium",
    interestSummary:
      "Les pasaste tarifas para renders de un hotel (Art Basel). Eligieron otra dirección para ese proyecto, pero quieren colaborar en el futuro.",
    notes: "Contacto: Shubhangi Agarwal. Reunión por Teams en agosto.",
    lastContactAt: "2026-08-17T13:53:08Z",
  },
  {
    name: "IDV Design Studio",
    location: "España",
    language: "es",
    priority: 3,
    services: "A,B",
    whatTheyDo: "Estudio de diseño.",
    contact: "idv.dest@gmail.com",
    interest: "low",
    interestSummary: "Le gustó el portfolio, pero ahora mismo no necesitan apoyo adicional.",
    notes: "Contacto: Xabi.",
    lastContactAt: "2026-08-11T14:35:21Z",
  },
];

// Current client's email, for the Clientes tab.
export const DANI_CONTACT = "dani@brandspaddock.com";
