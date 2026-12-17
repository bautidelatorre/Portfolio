import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

// Bump when the rules change so existing replies are classified again.
export const INTEREST_VERSION = "2";

const Result = z.object({
  interest: z.enum(["meeting", "high", "medium", "low", "none"]),
  summary: z.string(),
  proposedMeeting: z
    .string()
    .describe("Fecha y hora propuesta para la reunión en ISO 8601 con zona horaria, o vacío si no proponen una."),
});

export type InterestResult = z.infer<typeof Result>;

const SYSTEM = `Sos el asistente comercial de Bautista, diseñador industrial (Córdoba, Argentina, UTC-3) que ofrece modelado 3D, renders y diseño de mobiliario a estudios de diseño.
Te paso la respuesta que un estudio le mandó a Bautista. Clasificá el interés del estudio, de mayor a menor:
- meeting: pide o acepta explícitamente una reunión, llamada o videollamada, o propone un día/horario para hablar.
- high: quiere avanzar sin pedir reunión (pide precios o presupuesto, propone una prueba, manda un brief o un proyecto concreto).
- medium: interesado pero sin acción concreta ("lo voy a analizar", "lo vemos con el equipo", "lo guardamos para más adelante", pide más información general).
- low: respuesta cortés sin interés real por ahora (no tienen necesidad actual, ya tienen proveedores).
- none: rechazo claro, piden no ser contactados, o es una respuesta automática (fuera de oficina, recibido).
En summary escribí en español, en una frase de máximo 25 palabras, qué dijeron y cuál es el próximo paso sugerido para Bautista.
En proposedMeeting, si proponen un día y hora concretos, devolvelos en ISO 8601 con zona horaria (si no aclaran zona, asumí la del estudio o UTC-3). Usá la fecha del mail para resolver "el martes", "mañana", etc. Si no hay fecha y hora concretas, dejalo vacío.`;

export async function classifyInterest(
  studioName: string,
  reply: string,
  receivedAt: Date
): Promise<InterestResult | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || !reply.trim()) return null;
  const client = new Anthropic({ apiKey });
  const response = await client.messages.parse({
    model: process.env.CRM_MODEL || "claude-haiku-5-5",
    max_tokens: 500,
    system: SYSTEM,
    output_config: { format: zodOutputFormat(Result) },
    messages: [
      {
        role: "user",
        content: `Estudio: ${studioName}\nFecha del mail: ${receivedAt.toISOString()}\n\nRespuesta (texto del mail, puede estar en inglés):\n"""\n${reply.slice(0, 4000)}\n"""`,
      },
    ],
  });
  return response.parsed_output ?? null;
}
