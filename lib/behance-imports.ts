// Projects from Bauti's Behance, imported into the database from /admin with
// the "Cargar proyectos de Behance" button (only if their slug does not exist
// yet). Images are hotlinked from Behance's CDN, like the other projects,
// except Nixus, whose Behance layout (text + collages) is rebuilt as stacked
// slices in /public/projects/nixus.
// After importing, they are edited from /admin like any other project.

import type { ProjectImage } from "@/lib/types";

export type BundledProject = {
  slug: string;
  title: string;
  description: string;
  tags: string[];
  images: ProjectImage[];
  externalUrl: string;
  // If a project with this slug already exists and its first image is one of
  // these, /admin offers to replace its images with the current ones.
  legacyCoverUrls?: string[];
};

export const BUNDLED_PROJECTS: BundledProject[] = [
  {
    slug: "ai-cmf-color-variations",
    title: "AI CMF — Color & Material Variations",
    description:
      "A CMF study made on an AI canvas on top of my own product renders (ice blue is the original color). Workflow: each base render is linked to a reference, a color one (an orange gradient) or a material one (terrazzo packaging), and goes through a Recolor node, which changes the color of the marked areas while keeping texture, material and lighting. The results are then upscaled 2x to refine small details, and the best ones are carried into other views and lifestyle shots with hands. The references and the workflow come first, then all the results; the videos show part of the process. Concept exercise; the products and their brands belong to their owners.",
    tags: ["AI CMF", "Color Material Finish"],
    externalUrl: "https://www.instagram.com/estudiobata/",
    images: [
      { url: "/projects/ai-cmf/cover.jpg", alt: "Cover (carousel only)" },
      { url: "/projects/ai-cmf/01-ref.webp", alt: "Reference — original render, ice blue case" },
      { url: "/projects/ai-cmf/02-ref.webp", alt: "Reference — original render, open case" },
      { url: "/projects/ai-cmf/03-ref.webp", alt: "Reference — original render, case and stick" },
      { url: "/projects/ai-cmf/04-ref.webp", alt: "Reference — color (orange gradient)" },
      { url: "/projects/ai-cmf/05-ref.webp", alt: "Reference — material (terrazzo packaging)" },
      { url: "/projects/ai-cmf/06-ref.webp", alt: "Reference — second device" },
      { url: "/projects/ai-cmf/workflow.webp", alt: "Workflow on the AI canvas: base render + reference → Recolor → Upscale 2x" },
      { url: "/projects/ai-cmf/07-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/08-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/09-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/10-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/11-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/12-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/13-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/14-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/15-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/16-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/17-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/18-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/19-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/20-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/21-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/22-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/23-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/24-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/25-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/26-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/27-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/28-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/29-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/30-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/31-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/32-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/33-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/34-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/35-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/36-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/37-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/38-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/39-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/40-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/41-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/42-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/43-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/44-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/45-render.webp", alt: "AI CMF variation" },
      { url: "/projects/ai-cmf/color-variations.mp4", alt: "Process video — color variations" },
      { url: "/projects/ai-cmf/material-variations.mp4", alt: "Process video — material variations" },
    ],
    // First version (video only); /admin offers to update it.
    legacyCoverUrls: ["/projects/ai-cmf/color-cover.jpg"],
  },
  {
    slug: "furniture-design-portfolio-2026",
    title: "Portfolio 2026 — Furniture Design",
    description:
      "A selection of furniture developed at Jonny Gallardo & Asociados, where I work as a furniture designer: the Terra, Mitta and Kurbë chairs. Each piece explores structure, joinery and material through a simple, direct design language, from the first concept and details to the finished, manufactured product.",
    tags: ["Furniture Design", "Industrial Design"],
    externalUrl: "https://www.behance.net/gallery/246728939/PORTFOLIO-2026-Furmiture-Design-Industrial-Designer",
    images: [
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/e8c656246728939.69caf81e8ffc2.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/a22cbe246728939.69caf81e918a7.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/7306e5246728939.69caf81e90829.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/4897ed246728939.69caf81e950ad.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/b27a2d246728939.69caf81e9106a.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/4f28d1246728939.69caf81e97f11.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/8dda70246728939.69caf81e943b6.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/8ff037246728939.69caf81e93d46.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/2ff6e5246728939.69caf81e92153.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/5dc11c246728939.69caf81e95d8b.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/77f9db246728939.69caf81e9369b.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/5d5d93246728939.69caf81e998b7.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/ce6fdf246728939.69caf81e98bad.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/5aafed246728939.69caf81e9a6ea.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/242600246728939.69caf81e9786f.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/50109d246728939.69caf81e94a20.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/9a4ad4246728939.69caf81e98560.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/ddb864246728939.69caf81e95707.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/83c8b1246728939.69caf81e96b08.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/6fe14b246728939.69caf81e93039.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/70d896246728939.69caf81e99fd1.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/970504246728939.69caf81e991f4.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/eb17bf246728939.69caf81e92989.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/a8a088246728939.69caf81e971ce.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/841e2a246728939.69caf81e96433.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/606692246728939.69caf81e9b49d.jpg", alt: "Portfolio 2026 — Furniture Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/2cf958246728939.69caf81e9adc3.jpg", alt: "Portfolio 2026 — Furniture Design" },
    ],
  },
  {
    slug: "silla-kurbe",
    title: "Kurbë Chair",
    description:
      "Designed by Jonny Gallardo & Asociados for Pergamino Muebles, the KURBË chair combines simplicity and elegance. A curved backrest and a carefully crafted wooden seat give it a level of detail that stands out at first sight, while rear legs inclined forward convey firmness and a subtle aggression in perfect harmony with the backrest. The upholstered cushion can be easily removed for cleaning or color replacement.",
    tags: ["Furniture Design", "Industrial Design"],
    externalUrl: "https://www.behance.net/gallery/174818831/SILLA-KURBE",
    images: [
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/8fd2cd174818831.64a8cd787ca38.jpg", alt: "Kurbë chair" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/b9e305174818831.64a8cd787f0c1.jpg", alt: "Kurbë chair" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/03e311174818831.64a8cd787d81c.jpg", alt: "Kurbë chair" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/412721174818831.64a8cd787e34e.jpg", alt: "Kurbë chair" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/267492174818831.64a8cd787fb7d.jpg", alt: "Kurbë chair" },
    ],
  },
  {
    slug: "mesa-de-luz-brut",
    title: "Brut Nightstand",
    description:
      "Brut is a nightstand built from folded steel sheet with a raw, honest finish. Its bent edges, exposed fasteners and open shelf turn the manufacturing process into the aesthetic of the piece: an industrial object designed to live quietly next to the bed.",
    tags: ["Furniture Design", "Industrial Design"],
    externalUrl: "https://www.behance.net/gallery/236769731/Mesa-de-luz-Brut-Industrial-Design",
    images: [
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/69fe31236769731.68f25be203591.jpg", alt: "Brut nightstand" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/fa94f9236769731.68f25be202af9.jpg", alt: "Brut nightstand" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/4958a0236769731.68f25be1f3c77.jpg", alt: "Brut nightstand" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/a413c3236769731.68f25be1f302f.jpg", alt: "Brut nightstand" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/5612c9236769731.68f25be200cd7.jpg", alt: "Brut nightstand" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/3427dc236769731.68f25be20178e.jpg", alt: "Brut nightstand" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/3747bb236769731.68f25be2021fa.jpg", alt: "Brut nightstand" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/c46ffb236769731.68f25be20403a.jpg", alt: "Brut nightstand" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/6b729f236769731.68f25be204ab7.jpg", alt: "Brut nightstand" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/49b2d8236769731.68f25be200462.jpg", alt: "Brut nightstand" },
    ],
  },
  {
    slug: "nixus-bottle-ball-charger",
    title: "Nixus Bottle Ball Charger Renders",
    description:
      "NIXUS One is the world's first smart ball charger for tennis and padel, developed in the Netherlands. You load balls that have lost pressure into the tube and it measures and restores each one to its target pressure. To show it in context, I built a set of renders around the product: resting on a bed of tennis balls, opening up to reveal the ball inside, floating in a clean studio, and glowing at night. These renders were made as a practice exercise; I had no involvement in the design of the product and all rights belong to NIXUS.",
    tags: ["Product Rendering", "CGI"],
    externalUrl: "https://www.behance.net/gallery/259093967/Nixus-Bottle-Ball-Charger-Renders",
    images: [
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/5c626e259093967.6b089cd32e86c.png", alt: "Cover (carousel only)" },
      { url: "/projects/nixus/01.webp", alt: "Tennis balls" },
      { url: "/projects/nixus/02.webp", alt: "NIXUS One — intro" },
      { url: "/projects/nixus/03.webp", alt: "Opening up to reveal the ball" },
      { url: "/projects/nixus/04.webp", alt: "Off-white and gravel red" },
      { url: "/projects/nixus/05.webp", alt: "Two sizes" },
      { url: "/projects/nixus/06.webp", alt: "Display and cap detail" },
      { url: "/projects/nixus/07.webp", alt: "Cap details" },
      { url: "/projects/nixus/08.webp", alt: "How it works" },
      { url: "/projects/nixus/09.webp", alt: "Floating in a clean studio" },
      { url: "/projects/nixus/10.webp", alt: "Glowing at night" },
      { url: "/projects/nixus/11.webp", alt: "Built for night play" },
      { url: "/projects/nixus/12.webp", alt: "Display modes" },
      { url: "/projects/nixus/13.webp", alt: "Different display modes" },
      { url: "/projects/nixus/14.webp", alt: "Details" },
      { url: "/projects/nixus/15.webp", alt: "Thank you" },
    ],
    // Earlier version (one Behance module per image); /admin offers to update it.
    legacyCoverUrls: [
      "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/5c626e259093967.6b089cd32e86c.png",
    ],
  },
  {
    slug: "interior-exterior-design-portfolio",
    title: "Portfolio — Interior & Exterior Design",
    description:
      "Architectural visualization of homes and their surroundings: exteriors with pools, gardens and compact modular houses shown by day and night, and interiors of bedrooms, living rooms, kitchens and home offices. Each scene is modelled, furnished, lit and rendered to present the space before it is built.",
    tags: ["Interior Visualization", "Architectural Rendering"],
    externalUrl: "https://www.behance.net/gallery/228888135/Portfolio-Interior-Exterior-Design",
    images: [
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/94e6eb228888135.685af0dba697a.png", alt: "Cover (carousel only)" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/4d6aa0228888135.685af0dbad53c.png", alt: "Portfolio — Interior & Exterior Design" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/bd97c0228888135.685af0dbaff51.png", alt: "Index: exterior and interior" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/94e6eb228888135.685af0dba697a.png", alt: "Exterior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/6c9967228888135.685af0dbabf35.png", alt: "Exterior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/ea4152228888135.685af0dbaca95.png", alt: "Exterior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/3a99ba228888135.685af0dba701a.png", alt: "Exterior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/7a501f228888135.685af0dba53a7.png", alt: "Exterior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/704489228888135.685af0dba74ca.png", alt: "Exterior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/e808a0228888135.685af0dbaa081.png", alt: "Exterior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/aa1f85228888135.685af0dba7b27.png", alt: "Exterior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/502e3b228888135.685af0dba82b5.png", alt: "Exterior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/8fc921228888135.685af0dbb0bcd.png", alt: "Exterior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/b50d04228888135.685af0dba8a88.png", alt: "Exterior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/af8dc9228888135.685af0dbae064.png", alt: "Exterior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/068764228888135.685af0dbaa5c9.png", alt: "Interior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/f2162a228888135.685af0dba5a59.png", alt: "Interior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/6bf7de228888135.685af0dbaebe0.png", alt: "Interior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/cd7c22228888135.685af0dba9ba1.png", alt: "Interior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/401f0b228888135.685af0dbab414.png", alt: "Interior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/eed1c5228888135.685af0dba626c.png", alt: "Interior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/a1b243228888135.685af0dbb04bc.png", alt: "Interior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/d9da57228888135.685af0dbaf715.png", alt: "Interior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/5ecce8228888135.685af0dba9448.png", alt: "Interior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/60e67e228888135.685af0dbb1124.png", alt: "Interior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/6b53b6228888135.685af0dbb27de.png", alt: "Interior render" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/70328f228888135.685af0dbb20b0.png", alt: "Interior render" },
    ],
  },
];

// On Vercel preview deployments, show bundled projects that are not in the
// database yet, so they can be reviewed before importing them in production.
// Bundled projects that were merged into another one: the import removes them.
export const RETIRED_SLUGS = ["ai-cmf-material-variations"];

export function isLegacyVersion(
  bundled: BundledProject,
  images: ProjectImage[]
): boolean {
  if (!bundled.legacyCoverUrls || images.length === 0) return false;
  return (
    bundled.legacyCoverUrls.includes(images[0].url) &&
    images.every((im) => im.url.includes("mir-s3-cdn-cf.behance.net"))
  );
}

export const SHOW_BUNDLED_PREVIEW = process.env.VERCEL_ENV === "preview";
