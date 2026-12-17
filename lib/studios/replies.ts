// Reply templates for the situations that repeat the most. They fill in the
// studio name and, for prices, the hourly rate and packages from Ajustes.
import type { Rates } from "@/lib/crm/rates";
import { minHoursOf, money, priceRange } from "@/lib/crm/rates";

export type TemplateId = "first" | "price" | "meeting" | "thinking" | "followup" | "rejected";

export const TEMPLATE_LABELS: Record<TemplateId, string> = {
  first: "Primer contacto",
  price: "Pide precio",
  meeting: "Pide reunión",
  thinking: "\u201cLo analizo\u201d",
  followup: "Seguimiento (no respondió)",
  rejected: "Rechazó",
};

type StudioLike = { name: string; language: string };

const WEB = "https://bautidelatorre.vercel.app";

// Bauti's rule: every email with prices says they are approximate.
export const PRICE_NOTE_ES = [
  "Son un aproximado de lo que suelo cobrar: el precio final es relativo y depende del flujo de trabajo y de la sinergia que se dé en cada proyecto.",
];
export const PRICE_NOTE_EN = [
  "They're an approximation of what I usually charge: the final price is relative and depends on the workflow and the synergy we build on each project.",
];

export function replyTemplate(
  id: Exclude<TemplateId, "first">,
  studio: StudioLike,
  rates: Rates
): string {
  const es = studio.language === "es";
  const sign =
    id === "price"
      ? [es ? "Saludos cordiales," : "Kind regards,", "Bautista de la Torre"]
      : [es ? "Saludos," : "Best regards,", "Bautista de la Torre"];
  const hello = es ? `Hola equipo de ${studio.name},` : `Hi ${studio.name} team,`;
  const list = rates.packages.map((p) => {
    const lo = minHoursOf(p);
    const time =
      lo === p.hours
        ? es ? `alrededor de ${p.hours} h` : `around ${p.hours} h`
        : es ? `entre ${lo} y ${p.hours} h` : `${lo} to ${p.hours} h`;
    return `– ${es ? p.name : p.nameEn}: ${time} · ${priceRange(rates, lo, p.hours)}`;
  });
  const lines: Record<typeof id, string[]> = es
    ? {
        price: [
          "¡Gracias por la respuesta! Trabajo por hora, a " + `${money(rates, rates.hourly)} la hora.`,
          "",
          "Como referencia, estos son los tiempos estimados de los trabajos más comunes. Dependen de la complejidad del producto, de lo que haya que renderizar y de las especificaciones de cada cliente, así que no son exactos:",
          ...list,
          "",
          ...PRICE_NOTE_ES,
          "",
          "Si me contás qué necesitan (cantidad de productos, imágenes y plazos) les paso un presupuesto más preciso.",
          "",
          `Además, actualicé mi página web: si le quieren dar un vistazo, estaría muy agradecido. ${WEB}`,
          "",
          "Desde ya, muchas gracias y espero que podamos colaborar en el futuro.",
        ],
        meeting: [
          "¡Gracias! Me encantaría que lo hablemos en una llamada.",
          "",
          "¿Les queda bien [día] a las [hora] (hora de Argentina, GMT-3)? Si no, díganme qué horario les sirve y lo coordinamos. Les mando la invitación con el link de Google Meet.",
        ],
        thinking: [
          "¡Gracias por tomarse el tiempo de verlo! Quedo a disposición para lo que necesiten.",
          "",
          `Si les sirve para decidir, puedo hacer una pieza de prueba con uno de sus productos. Más ejemplos de mi trabajo: ${WEB}`,
          "",
          "Les escribo en un par de semanas para ver cómo siguen.",
        ],
        followup: [
          "Les escribo de nuevo por si mi mail anterior se perdió en la bandeja.",
          "",
          `Sigo disponible para ayudarlos con modelado 3D y renders de producto. Pueden ver ejemplos acá: ${WEB}`,
          "",
          "¿Les interesaría que hagamos una prueba sin compromiso?",
        ],
        rejected: [
          "¡Gracias por responder y por la sinceridad! Lo entiendo perfectamente.",
          "",
          "Si más adelante necesitan una mano con renders o modelado, quedo a disposición. ¡Éxitos con los próximos proyectos!",
        ],
      }
    : {
        price: [
          `Thanks for getting back to me! I work on an hourly basis, at ${money(rates, rates.hourly)} per hour.`,
          "",
          "For reference, these are the estimated times for the most common jobs. They depend on the product's complexity, what needs to be rendered and each client's specifications, so they're not exact:",
          ...list,
          "",
          ...PRICE_NOTE_EN,
          "",
          "If you tell me what you need (number of products, images and deadlines) I'll send you a more precise quote.",
          "",
          `I've also just updated my website, I'd be grateful if you took a look: ${WEB}`,
          "",
          "Thanks so much in advance, and I hope we get to collaborate in the future.",
        ],
        meeting: [
          "Thank you! I'd love to talk it through on a call.",
          "",
          "Would [day] at [time] (Argentina time, GMT-3) work for you? Otherwise let me know what suits you and I'll send an invite with a Google Meet link.",
        ],
        thinking: [
          "Thanks for taking the time to look at it! I'm happy to help whenever you need.",
          "",
          `If it helps you decide, I can do a test piece with one of your products. More of my work: ${WEB}`,
          "",
          "I'll check back in a couple of weeks.",
        ],
        followup: [
          "Just following up in case my previous email got buried in your inbox.",
          "",
          `I'm still available to help with 3D modelling and product renders. You can see examples here: ${WEB}`,
          "",
          "Would you be open to a no-commitment test piece?",
        ],
        rejected: [
          "Thanks for letting me know, I really appreciate the honest answer.",
          "",
          "If you ever need a hand with renders or modelling, feel free to reach out. Best of luck with your upcoming projects!",
        ],
      };
  return [hello, "", ...lines[id], "", ...sign].join("\n");
}
