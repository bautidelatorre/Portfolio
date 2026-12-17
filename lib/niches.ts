// "Niche" section: portfolio projects grouped by the client's industry.
// A first classification is made from each project's title, tags and
// description; Bauti corrects it from /admin/niches (saved in admin_kv).

export type Niche = {
  slug: string;
  label: string; // shown on the public site (English)
  labelEs: string; // shown in the admin / CRM
  blurb: string;
  // Words that point a project (or a studio we write to) to this niche.
  keywords: string[];
};

export const SITE_URL = "https://bautidelatorre.vercel.app";

// Order matters: when a project matches several niches, the first one in
// this list wins (the most specific niches go first), so each project lands
// in one niche unless Bauti adds more from /admin/niches.
export const NICHES: Niche[] = [
  {
    slug: "ai-cmf",
    label: "AI CMF",
    labelEs: "CMF con IA",
    blurb: "Color, material and finish variations explored with AI on top of real product renders: many options in minutes, consistent across every shot.",
    keywords: [
      "cmf", "ai cmf", "color material finish", "colour material finish", "color, material", "inteligencia artificial",
      "generative", "generativa",
    ],
  },
  {
    slug: "automotive-cgi",
    label: "Automotive & CGI",
    labelEs: "CGI y automotriz",
    blurb: "Photorealistic CGI of cars and complex hero objects, ready for campaigns.",
    keywords: [
      "car", "cars", "auto", "autos", "automotive", "automotriz", "vehicle", "vehículo", "pagani", "zonda",
      "ferrari", "porsche", "supercar", "motorsport", "motorcycle", "moto",
    ],
  },
  {
    slug: "interior-rendering",
    label: "Interior Visualization",
    labelEs: "Renders de interiores",
    blurb: "Architectural and interior renders: living spaces, kitchens and bathrooms shown before they are built.",
    keywords: [
      "interior", "interiors", "interiorismo", "interiores", "interior design", "arquitectura", "architecture",
      "architectural", "archviz", "living room", "kitchen", "cocina", "bathroom", "baño", "bedroom", "dormitorio",
      "apartment", "departamento", "house", "casa", "hospitality", "hotel", "retail", "espacio",
    ],
  },
  {
    slug: "animation",
    label: "Animation",
    labelEs: "Animación",
    blurb: "Product animations and motion pieces that explain how things work.",
    keywords: ["animation", "animación", "animacion", "motion", "video", "explainer"],
  },
  {
    slug: "furniture-design",
    label: "Furniture Design",
    labelEs: "Diseño de mobiliario",
    blurb: "Chairs, tables, storage and lighting designed for production.",
    keywords: [
      "furniture", "mueble", "muebles", "mobiliario", "chair", "silla", "table", "mesa", "nightstand",
      "mesa de luz", "shelf", "estante", "lamp", "lámpara", "lampara", "lighting", "iluminación", "sofa", "sofá",
      "stool", "banqueta", "cabinet", "steel",
    ],
  },
  {
    slug: "product-rendering",
    label: "Product Rendering",
    labelEs: "Renders de producto",
    blurb: "Packshots and product visualization for launches, e-commerce and catalogues.",
    keywords: [
      "render", "renders", "rendering", "renderizado", "cgi", "visualization", "visualización", "visualizacion",
      "keyshot", "packshot", "e-commerce", "ecommerce", "catálogo", "catalogue", "catalog", "campaign", "campaña",
    ],
  },
  {
    slug: "product-design",
    label: "Product Design",
    labelEs: "Diseño de producto",
    blurb: "Consumer products taken from concept to a manufacturable object.",
    keywords: [
      "product design", "diseño de producto", "producto", "rangefinder", "device", "gadget", "consumer",
      "electrónica", "electronics", "charger", "cargador", "faucet", "grifería", "griferia", "modular",
      "packaging", "stove", "estufa", "leña", "fireplace", "hogar", "appliance", "electrodoméstico",
    ],
  },
];

const VALID = new Set(NICHES.map((n) => n.slug));

export type NicheConfig = {
  // Overrides by niche slug (label / blurb), editable from the admin.
  niches?: Record<string, { label?: string; blurb?: string; hidden?: boolean }>;
  // projectSlug -> niche slugs. Projects not listed use the automatic guess.
  assign?: Record<string, string[]>;
};

function normalize(text: string) {
  return ` ${text.toLowerCase().replace(/[\s/|,.;:()\-–—]+/g, " ")} `;
}

function score(text: string, niche: Niche) {
  const t = normalize(text);
  return niche.keywords.reduce((n, k) => (t.includes(normalize(k)) ? n + 1 : n), 0);
}

type ProjectLike = { slug: string; title: string; tags: string[]; description: string };

// Automatic guess: title and tags weigh double, so one hit there (or two in
// the description) is enough. Falls back to product design.
export function guessProjectNiches(p: ProjectLike) {
  // Title and tags decide first; the description only breaks a tie-less case.
  const strong = `${p.title} ${p.tags.join(" ")}`;
  const byTitle = NICHES.find((n) => score(strong, n) > 0);
  if (byTitle) return [byTitle.slug];
  const byText = NICHES.find((n) => score(p.description, n) >= 2);
  return [byText?.slug ?? "product-design"];
}

export function projectNiches(p: ProjectLike, config: NicheConfig) {
  const manual = config.assign?.[p.slug]?.filter((s) => VALID.has(s));
  return manual?.length ? manual : guessProjectNiches(p);
}

export function resolvedNiches(config: NicheConfig) {
  return NICHES.map((n) => ({
    ...n,
    label: config.niches?.[n.slug]?.label || n.label,
    blurb: config.niches?.[n.slug]?.blurb ?? n.blurb,
    hidden: !!config.niches?.[n.slug]?.hidden,
  }));
}

// For the CRM: the most likely niche of a studio, from what we know of it.
export function guessStudioNiche(text: string) {
  const ranked = NICHES.map((n) => ({ slug: n.slug, s: score(text, n) }))
    .filter((h) => h.s > 0)
    .sort((a, b) => b.s - a.s);
  return ranked[0]?.slug ?? null;
}

export function nicheUrl(slug: string) {
  return `${SITE_URL}/niche/${slug}`;
}

// Adds "– Furniture Design projects: <link>" under the Web/Behance links of a
// CRM message (or before the sign-off if those lines were edited away).
export function addNicheLink(body: string, slug: string, language: string) {
  const niche = NICHES.find((n) => n.slug === slug);
  if (!niche) return body;
  const url = nicheUrl(slug);
  if (body.includes(url)) return body;
  const line =
    language === "es" ? `– Proyectos de ${niche.labelEs.toLowerCase()}: ${url}` : `– ${niche.label} projects: ${url}`;
  const lines = body.split("\n");
  const behance = lines.findIndex((l) => l.startsWith("– Behance:"));
  if (behance !== -1) {
    lines.splice(behance + 1, 0, line);
    return lines.join("\n");
  }
  const signOff = lines.findIndex((l) => /^(saludos|un saludo|best|kind regards|regards)/i.test(l.trim()));
  if (signOff !== -1) {
    lines.splice(signOff, 0, line, "");
    return lines.join("\n");
  }
  return `${body}\n\n${line}`;
}
