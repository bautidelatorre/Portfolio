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

export const NICHES: Niche[] = [
  {
    slug: "product-design",
    label: "Product Design",
    labelEs: "Diseño de producto",
    blurb: "Consumer products taken from concept to a manufacturable object.",
    keywords: [
      "product design", "diseño de producto", "producto",
      "rangefinder", "device", "gadget", "consumer", "electrónica", "electronics", "charger", "cargador",
      "faucet", "grifería", "griferia", "modular", "packaging", "objeto", "object",
    ],
  },
  {
    slug: "furniture-design",
    label: "Furniture Design",
    labelEs: "Mobiliario",
    blurb: "Chairs, tables, storage and lighting designed for production.",
    keywords: [
      "furniture", "mueble", "mobiliario", "chair", "silla", "table", "mesa", "nightstand", "mesa de luz",
      "shelf", "estante", "lamp", "lámpara", "lampara", "lighting", "iluminación", "sofa", "sofá", "stool",
      "banqueta", "cabinet", "steel",
    ],
  },
  {
    slug: "interior-design",
    label: "Interior Design",
    labelEs: "Diseño de interiores",
    blurb: "Pieces and spaces for the home: fireplaces, bathrooms, kitchens and living areas.",
    keywords: [
      "interior", "interiorismo", "interiores", "arquitectura", "architecture", "hogar", "home", "fireplace",
      "leña", "lena", "stove", "estufa", "kitchen", "cocina", "bathroom", "baño", "bano", "grifería",
      "griferia", "faucet", "decoración", "decoracion", "decor", "hospitality", "retail", "espacio",
    ],
  },
  {
    slug: "product-rendering",
    label: "Product Rendering",
    labelEs: "Renderizado de producto",
    blurb: "Photorealistic CGI and product visualization for launches, e-commerce and campaigns.",
    keywords: [
      "render", "renders", "rendering", "renderizado", "cgi", "3d", "visualization", "visualización",
      "visualizacion", "keyshot", "blender", "e-commerce", "ecommerce", "campaign", "campaña", "fotografía de producto",
    ],
  },
  {
    slug: "animation",
    label: "Animation",
    labelEs: "Animación",
    blurb: "Product animations and motion pieces that explain how things work.",
    keywords: ["animation", "animación", "animacion", "motion", "video", "explainer", "3d animation"],
  },
  {
    slug: "apparel",
    label: "Apparel & Sport",
    labelEs: "Indumentaria y deporte",
    blurb: "Sportswear, footwear and accessories for apparel brands.",
    keywords: [
      "apparel", "indumentaria", "fashion", "moda", "clothing", "ropa", "footwear", "calzado", "sneaker",
      "zapatilla", "textile", "textil", "sport", "deporte", "nike", "golf", "accessories", "accesorios",
    ],
  },
];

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
  const strong = `${p.title} ${p.tags.join(" ")}`;
  const hits = NICHES.map((n) => ({ slug: n.slug, s: score(strong, n) * 2 + score(p.description, n) }))
    .filter((h) => h.s >= 2)
    .sort((a, b) => b.s - a.s);
  return hits.length ? hits.map((h) => h.slug) : ["product-design"];
}

export function projectNiches(p: ProjectLike, config: NicheConfig) {
  return config.assign?.[p.slug] ?? guessProjectNiches(p);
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
  return `${SITE_URL}/#niche/${slug}`;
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
