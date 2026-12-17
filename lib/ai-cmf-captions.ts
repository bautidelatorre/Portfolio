// Captions for the AI CMF gallery: which images are references and which
// reference each result comes from (mapping confirmed with Bauti, 2026-12-17).
// Kept in code, keyed by file name, so it works without touching the database.

const REF = {
  r1: "Ref 1 · base render",
  r2: "Ref 2 · open case",
  r3: "Ref 3 · case + stick",
  r4: "Ref 4 · color",
  r5: "Ref 5 · material",
  r6: "Ref 6 · device",
};

const CAPTIONS: Record<string, string> = {
  "01-ref.webp": `Reference · ${REF.r1} (original ice blue)`,
  "02-ref.webp": `Reference · ${REF.r2} (original)`,
  "03-ref.webp": `Reference · ${REF.r3} (original)`,
  "04-ref.webp": `Reference · ${REF.r4} (orange gradient)`,
  "05-ref.webp": `Reference · ${REF.r5} (terrazzo packaging)`,
  "06-ref.webp": `Reference · ${REF.r6}`,
  "workflow.webp": "Workflow · base render + reference → Recolor → Upscale 2x",
  "07-render.webp": "Result · from Ref 1 (recolor)",
  "08-render.webp": "Result · from Ref 1 (recolor)",
  "09-render.webp": "Result · from Ref 1 (graphite)",
  "10-render.webp": "Result · from Ref 1 (graphite)",
  "11-render.webp": "Result · from Ref 1 · hand generated with AI",
  "12-render.webp": "Result · from Ref 2 (recolor)",
  "13-render.webp": "Result · from Ref 2 · hands generated with AI",
  "14-render.webp": "Result · Ref 1 + Ref 4 (color)",
  "15-render.webp": "Result · Ref 1 + Ref 4 · upscale 2x",
  "16-render.webp": "Result · Ref 2 + Ref 4 (color)",
  "17-render.webp": "Result · Ref 2 + Ref 4 · upscale 2x",
  "18-render.webp": "Result · Ref 3 + Ref 5 (material)",
  "20-render.webp": "Result · Ref 1 + Ref 5 · hand generated with AI",
  "21-render.webp": "Result · Ref 1 + Ref 5 · hand generated with AI, upscale 2x",
  "30-render.webp": "Result · Ref 1 + Ref 5 · hand generated with AI",
  "43-render.webp": "Result · recolor of the Vectary terrazzo render (next image)",
  "44-render.webp": "Base render (terrazzo, made in Vectary)",
  "45-render.webp": "Result · from Ref 6 (device) · hands generated with AI",
};

// Every other numbered render is a material variation of Ref 1 with Ref 5.
const DEFAULT_RESULT = "Result · Ref 1 + Ref 5 (material)";

export const AI_CMF_NOTE =
  "Each image says whether it is a reference or a result, and which references it comes from. The shots with hands are AI too: the hands are generated on the canvas, not photographed.";

export function aiCmfCaption(url: string): string | null {
  const file = url.split("/").pop() ?? "";
  if (CAPTIONS[file]) return CAPTIONS[file];
  if (/^\d+-render\.webp$/.test(file)) return DEFAULT_RESULT;
  return null;
}
