import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

const Result = z.object({
  interest: z.enum(["high", "medium", "low", "none"]),
  summary: z.string(),
});

export type InterestResult = z.infer<typeof Result>;

const SYSTEM = `Sos el asistente comercial de Bautista, diseñador industrial que ofrece modelado 3D, renders y diseño de mobiliario a estudios de diseño.
Te paso la respuesta que un estudio le mandó a Bautista. Clasificá el interés del estudio:
- high: quiere avanzar (pide precios, propone una prueba, un llamado, manda un proyecto o un brief).
- medium: interesado pero sin acción concreta (le gusta el trabajo, lo guarda para más adelante, pide más información general).
- low: respuesta cortés sin interés real por ahora (no tienen necesidad actual, ya tienen proveedores).
- none: rechazo claro, piden no ser contactados, o es una respuesta automática (fuera de oficina, recibido).
En summary escribí en español, en una frase de máximo 25 palabras, qué dijeron y cuál es el próximo paso sugerido para Bautista.`;

export async function classifyInterest(studioName: string, reply: string): Promise<InterestResult | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || !reply.trim()) return null;
  const client = new Anthropic({ apiKey });
  const response = await client.messages.parse({
    model: process.env.CRM_MODEL || "claude-haiku-5-5",
    max_tokens: 400,
    system: SYSTEM,
    output_config: { format: zodOutputFormat(Result) },
    messages: [
      {
        role: "user",
        content: `Estudio: ${studioName}\n\nRespuesta (texto del mail, puede estar en inglés):\n"""\n${reply.slice(0, 4000)}\n"""`,
      },
    ],
  });
  return response.parsed_output ?? null;
}
