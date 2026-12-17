// Ready-made outreach messages, in Spanish or English depending on the studio.
// Services: A = presentation renders, B = 3D models + catalogue renders,
// C = extra capacity (overflow), D = product design support.

export type StudioLanguage = "es" | "en";
export type StudioStatus = "pending" | "sent" | "replied" | "client" | "no_reply" | "rejected" | "discarded";

export const STATUS_LABELS: Record<StudioStatus, string> = {
  pending: "Por contactar",
  sent: "Mail enviado",
  replied: "Respondió",
  client: "Cliente",
  no_reply: "Sin respuesta",
  rejected: "Rechazó el servicio",
  discarded: "Descartado",
};

export const INTEREST_LABELS: Record<string, string> = {
  meeting: "Quiere reunión",
  high: "Interés alto",
  medium: "Interés medio",
  low: "Interés bajo",
  none: "Sin interés",
};

export const SERVICE_LABELS: Record<string, string> = {
  A: "Renders para presentar diseños",
  B: "Modelado 3D y renders de catálogo",
  C: "Capacidad extra (overflow)",
  D: "Diseño de producto",
};

const WEB = "https://bautidelatorre.vercel.app";
const BEHANCE = "https://www.behance.net/bautistadelatorre";

const OPENINGS: Record<StudioLanguage, Record<string, string>> = {
  en: {
    A: "I help furniture designers present new concepts to manufacturers with photorealistic renders, before a prototype exists. I've been following your work and think I could take the visual side off your plate.",
    B: "I model and render furniture for catalogues and web: clean 3D models, material and colour variants, and lifestyle scenes without a photo shoot.",
    C: "I work as a remote 3D partner for design studios: modelling, texturing and photoreal renders, delivered under your studio's name. I already do this for a studio abroad.",
    D: "I can also support furniture development: sketches, form refinement and CAD, as part of your network of collaborators.",
  },
  es: {
    A: "Ayudo a diseñadores de mobiliario a presentar conceptos nuevos a fabricantes con renders fotorrealistas, antes de que exista un prototipo. Vengo siguiendo su trabajo y creo que podría encargarme de toda la parte visual.",
    B: "Modelo y renderizo mobiliario para catálogos y web: modelos 3D limpios, variantes de material y color, y escenas ambientadas sin necesidad de una sesión de fotos.",
    C: "Trabajo como socio 3D remoto para estudios de diseño: modelado, texturizado y renders fotorrealistas, entregados con el nombre del estudio. Ya lo hago para un estudio del exterior.",
    D: "También puedo dar apoyo en el desarrollo de mobiliario: bocetos, ajustes de forma y CAD, como parte de su red de colaboradores.",
  },
};

export function parseServices(services: string): string[] {
  return Array.from(new Set(services.toUpperCase().match(/[ABCD]/g) ?? []));
}

export function buildMessage(studio: {
  name: string;
  language: string;
  services: string;
}): { subject: string; body: string } {
  const lang: StudioLanguage = studio.language === "es" ? "es" : "en";
  const codes = parseServices(studio.services);
  const openings = (codes.length > 0 ? codes : ["B"]).map((c) => OPENINGS[lang][c]);

  if (lang === "es") {
    return {
      subject: `Modelado 3D y renders para ${studio.name}`,
      body: [
        `Hola, equipo de ${studio.name}:`,
        "",
        "Soy Bautista de la Torre, diseñador industrial de Córdoba, Argentina, especializado en mobiliario.",
        "",
        ...openings.flatMap((o) => [o, ""]),
        "Pueden ver mi trabajo acá:",
        `– Web: ${WEB}`,
        `– Behance: ${BEHANCE}`,
        "",
        "Si les resulta útil, con gusto hago una pieza de prueba para que vean cómo trabajo.",
        "",
        "Saludos,",
        "Bautista de la Torre",
      ].join("\n"),
    };
  }

  return {
    subject: `3D modelling & renders for ${studio.name}`,
    body: [
      `Hi ${studio.name} team,`,
      "",
      "I'm Bautista de la Torre, an industrial designer based in Córdoba, Argentina, specialised in furniture.",
      "",
      ...openings.flatMap((o) => [o, ""]),
      "You can see my work here:",
      `– Web: ${WEB}`,
      `– Behance: ${BEHANCE}`,
      "",
      "If it sounds useful, I'd be happy to do a short test piece so you can see how I work.",
      "",
      "Best regards,",
      "Bautista de la Torre",
    ].join("\n"),
  };
}

export function isEmail(contact: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.trim());
}

export function contactUrl(contact: string) {
  const c = contact.replace(/^formulario en\s+/i, "").trim();
  if (!c || isEmail(c)) return null;
  return c.startsWith("http") ? c : `https://${c}`;
}

export function gmailComposeHref(to: string, subject: string, body: string) {
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    to.trim()
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
