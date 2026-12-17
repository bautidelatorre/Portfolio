// Projects from Bauti's Behance, imported into the database from /admin with
// the "Cargar proyectos de Behance" button (only if their slug does not exist
// yet). Images are hotlinked from Behance's CDN, like the other projects.
// After importing, they are edited from /admin like any other project.

import type { ProjectImage } from "@/lib/types";

export type BundledProject = {
  slug: string;
  title: string;
  description: string;
  tags: string[];
  images: ProjectImage[];
  externalUrl: string;
};

export const BUNDLED_PROJECTS: BundledProject[] = [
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
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/5c626e259093967.6b089cd32e86c.png", alt: "NIXUS One renders" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/fs_webp/f1fb95259093967.6b089cd32e515.png", alt: "NIXUS One renders" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_1200_webp/953a33259093967.6b089cd131737.png", alt: "NIXUS One renders" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_1200_webp/d75aa9259093967.6b089cd131fc4.png", alt: "NIXUS One renders" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/bf94c2259093967.6b089cd32ebb3.png", alt: "NIXUS One renders" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_1200_webp/4eabbd259093967.6b089cd18cb7f.png", alt: "NIXUS One renders" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_1200_webp/a8f845259093967.6b089cd18c626.png", alt: "NIXUS One renders" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/305e85259093967.6b089cd1df850.png", alt: "NIXUS One renders" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_3840_webp/665289259093967.6b089cd32eefa.png", alt: "NIXUS One renders" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_1200_webp/331376259093967.6b089cd241981.png", alt: "NIXUS One renders" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_1200_webp/c3af9e259093967.6b089cd24268c.png", alt: "NIXUS One renders" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/max_1200_webp/f1e1e7259093967.6b089cd241d7e.png", alt: "NIXUS One renders" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/disp_webp/565001259093967.6b089cd2a4a92.png", alt: "NIXUS One renders" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/disp_webp/49c021259093967.6b089cd2a4243.png", alt: "NIXUS One renders" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/disp_webp/f7e6fc259093967.6b089cd2a460c.png", alt: "NIXUS One renders" },
      { url: "https://mir-s3-cdn-cf.behance.net/project_modules/disp_webp/972ffb259093967.6b089cd2a4db5.png", alt: "NIXUS One renders" },
    ],
  },
];

// On Vercel preview deployments, show bundled projects that are not in the
// database yet, so they can be reviewed before importing them in production.
export const SHOW_BUNDLED_PREVIEW = process.env.VERCEL_ENV === "preview";
