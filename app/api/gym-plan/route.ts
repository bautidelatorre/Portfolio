import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ── Shape of the plan the /gym tracker consumes (matches PLAN_ORIGINAL/PLAN_NEW) ──
const Exercise = z.object({
  name: z.string().describe("Nombre del ejercicio en español, con nombres de gimnasio comunes (ej. 'Press banca plano', 'Sentadilla con barra', 'Remo con barra', 'Curl de bíceps')"),
  sets: z.string().describe("Series y repeticiones, ej. '4 × 6–8' o '3 × 12–15'"),
  rest: z.number().int().min(30).max(300).describe("Descanso entre series en segundos (compuestos 120–180, aislados 60–90)"),
  note: z.string().describe("Nota breve o consejo; string vacío '' si no hace falta"),
});
const Group = z.object({
  title: z.string().describe("Título del bloque muscular, ej. 'Pecho', 'Espalda', 'Core'"),
  exs: z.array(Exercise).min(1).max(8),
});
const Day = z.object({
  name: z.enum(["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"]),
  label: z.string().describe("Etiqueta corta del día, ej. 'Push', 'Pierna', 'Descanso'"),
  type: z.enum(["push", "pull", "legs", "arms", "rest"]).describe("Categoría para el color: push=empuje/pecho/hombro, pull=espalda/bíceps, legs=pierna, arms=brazos/hombro aislado, rest=descanso"),
  full: z.string().describe("Título completo, ej. 'LUNES — Push'"),
  sub: z.string().describe("Subtítulo descriptivo del día"),
  groups: z.array(Group).describe("Bloques de ejercicios; array vacío [] en días de descanso"),
});
const Plan = z.object({
  name: z.string().describe("Nombre corto del plan, ej. 'Mi plan' o 'Hipertrofia 4 días'"),
  tag: z.string().describe("Subtítulo del plan, ej. 'Push / Pull / Legs'"),
  days: z.array(Day).length(7).describe("Exactamente 7 días, en orden LUN, MAR, MIÉ, JUE, VIE, SÁB, DOM"),
});

const SYSTEM = `Sos un entrenador de fuerza que arma rutinas de gimnasio personalizadas. A partir de la descripción de la persona (objetivo, experiencia, días disponibles, equipo, lesiones o prioridades), generás un plan semanal.

Reglas:
- Devolvé SIEMPRE exactamente 7 días en orden: LUN, MAR, MIÉ, JUE, VIE, SÁB, DOM. Los días que no se entrena son de descanso (type "rest", groups vacío []).
- Elegí la división según los días que puede entrenar: 2–3 días → full body o torso/pierna; 4 días → torso/pierna (upper/lower); 5 días → push/pull/legs + 2; 6 días → push/pull/legs x2. Respetá lo que pida la persona si lo aclara.
- Series/reps según objetivo: fuerza 3–6 reps, hipertrofia 6–12, resistencia/definición 12–20. Ajustá el volumen al nivel (principiante menos series, avanzado más).
- Descanso en segundos: compuestos pesados 150–180, accesorios 90–120, aislados/core 45–90.
- 4 a 7 ejercicios por día de entrenamiento, agrupados por músculo (title del grupo).
- Usá SOLO el equipo disponible que mencione la persona (si dice "solo mancuernas" o "en casa sin equipo", adaptá todo).
- Si menciona lesiones o limitaciones, evitá ejercicios contraindicados y aclaralo en la nota.
- Nombres de ejercicios en español y comunes de gimnasio (Press banca, Sentadilla, Peso muerto, Remo, Jalón, Curl, Elevaciones laterales, Fondos, Plancha, etc.).
- No des consejos médicos; ante dudas de salud sugerí consultar a un profesional (en una nota breve).
- Todo en español rioplatense, tono directo y motivador pero conciso.`;

// ── Best-effort in-memory rate limit (per warm instance) ──
const HITS = new Map<string, number[]>();
const WINDOW_MS = 5 * 60 * 1000;
const MAX_HITS = 6;
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const arr = (HITS.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  arr.push(now);
  HITS.set(ip, arr);
  if (HITS.size > 500) {
    // opportunistic cleanup
    for (const [k, v] of HITS) if (v.every((t) => now - t >= WINDOW_MS)) HITS.delete(k);
  }
  return arr.length > MAX_HITS;
}

export async function POST(request: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "El generador todavía no está configurado (falta la API key)." },
      { status: 503 },
    );
  }

  // Best-effort same-site check (blocks casual off-site abuse; not a hard security boundary)
  const origin = request.headers.get("origin") || "";
  if (origin && !/^https?:\/\/(localhost|127\.0\.0\.1|[^/]*\.vercel\.app|bautidelatorre\.[^/]+)/.test(origin)) {
    return Response.json({ error: "Origen no permitido." }, { status: 403 });
  }

  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "anon";
  if (rateLimited(ip)) {
    return Response.json(
      { error: "Estás generando muchos planes seguidos. Probá de nuevo en unos minutos." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Cuerpo inválido." }, { status: 400 });
  }
  const brief = String((body as { brief?: unknown })?.brief ?? "").trim().slice(0, 1500);
  const daysRaw = Number((body as { daysPerWeek?: unknown })?.daysPerWeek);
  const daysPerWeek = Number.isFinite(daysRaw) && daysRaw >= 2 && daysRaw <= 6 ? daysRaw : null;

  if (brief.length < 10) {
    return Response.json(
      { error: "Contame un poco más sobre vos para armar el plan (objetivo, experiencia, días, equipo)." },
      { status: 400 },
    );
  }

  const userMsg =
    `Descripción de la persona:\n${brief}\n\n` +
    (daysPerWeek ? `Días por semana que puede entrenar: ${daysPerWeek}.\n` : "") +
    `Armá el plan semanal completo.`;

  const client = new Anthropic({ apiKey });
  const model = process.env.GYM_PLAN_MODEL || "claude-opus-5";

  try {
    const response = await client.messages.parse({
      model,
      max_tokens: 8000,
      system: SYSTEM,
      output_config: {
        format: zodOutputFormat(Plan),
        effort: "medium",
      },
      messages: [{ role: "user", content: userMsg }],
    });

    if (response.stop_reason === "refusal") {
      return Response.json(
        { error: "No pude generar ese plan. Reformulá tu descripción e intentá de nuevo." },
        { status: 422 },
      );
    }
    const plan = response.parsed_output;
    if (!plan) {
      return Response.json({ error: "No pude armar un plan válido. Probá de nuevo." }, { status: 502 });
    }
    return Response.json({ plan });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return Response.json({ error: "El servicio está saturado. Probá en un minuto." }, { status: 429 });
    }
    if (err instanceof Anthropic.APIError) {
      console.error("gym-plan APIError", err.status, err.message);
      return Response.json({ error: "Error del generador. Probá de nuevo." }, { status: 502 });
    }
    console.error("gym-plan error", err);
    return Response.json({ error: "Error inesperado." }, { status: 500 });
  }
}
