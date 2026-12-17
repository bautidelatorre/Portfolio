// Projects from Bauti's Behance that are bundled with the site (images live in
// /public/projects). They are inserted into the database from /admin with the
// "Cargar proyectos de Behance" button, only if their slug does not exist yet.
// After that they are edited from /admin like any other project.

import type { ProjectImage } from "@/lib/types";

export type BundledProject = {
  slug: string;
  title: string;
  description: string;
  tags: string[];
  images: ProjectImage[];
  externalUrl: string;
};

const BEHANCE_PROFILE = "https://www.behance.net/bautistadelatorre";

const furniture = (page: number, alt: string): ProjectImage => ({
  url: `/projects/furniture-portfolio/${String(page).padStart(2, "0")}.webp`,
  alt,
});

const nixus = (n: number, alt: string): ProjectImage => ({
  url: `/projects/nixus-one/${String(n).padStart(2, "0")}.webp`,
  alt,
});

export const BUNDLED_PROJECTS: BundledProject[] = [
  {
    slug: "furniture-designer-portfolio",
    title: "Portfolio — Furniture Designer",
    description:
      "A selection of furniture developed at Jonny Gallardo & Asociados, where I worked as a furniture designer: the Terra, Mitta and Kurbë chairs. Each piece explores structure, joinery and material through a simple, direct design language. All designs belong to the studio; my involvement covered the presented projects with varying levels of participation.",
    tags: ["Furniture", "Industrial Design"],
    externalUrl: BEHANCE_PROFILE,
    images: [
      furniture(1, "Portfolio cover — Furniture Designer"),
      furniture(4, "Terra, Mitta and Kurbë chairs"),
      ...[5, 6, 7, 8, 9, 10, 11, 12].map((p) => furniture(p, "Terra chair")),
      ...[13, 14, 15, 16, 17, 18, 19, 20].map((p) => furniture(p, "Mitta chair")),
      ...[21, 22, 23, 24, 25, 26].map((p) => furniture(p, "Kurbë chair")),
    ],
  },
  {
    slug: "silla-kurbe",
    title: "Kurbë Chair",
    description:
      "Developed at Jonny Gallardo & Asociados for Pergamino Muebles, the KURBË Chair explores the relationship between simplicity and elegance through a refined and expressive design language. A curved backrest embraces the body, paired with a carefully crafted wooden seat, while rear legs inclined forward give the chair a sense of firmness and subtle aggression. A key innovation lies in its seat: the upholstered cushion can be easily removed for cleaning or color replacement, extending both the lifespan and versatility of the piece.",
    tags: ["Furniture", "Industrial Design"],
    externalUrl: BEHANCE_PROFILE,
    images: [26, 24, 21, 22, 23, 25].map((p) => furniture(p, "Kurbë chair")),
  },
  {
    slug: "nixus-bottle-ball-charger",
    title: "Nixus Bottle Ball Charger Renders",
    description:
      "NIXUS One is the world's first smart ball charger for tennis and padel, developed in the Netherlands. You load balls that have lost pressure into the tube and it measures and restores each one to its target pressure. To show it in context, I built a set of renders around the product: resting on a bed of tennis balls, opening up to reveal the ball inside, floating in a clean studio, and glowing at night. These renders were made as a practice exercise; I had no involvement in the design of the product and all rights belong to NIXUS.",
    tags: ["Product Rendering", "CGI"],
    externalUrl: BEHANCE_PROFILE,
    images: [
      nixus(1, "NIXUS One off-white and gravel red"),
      nixus(2, "NIXUS One on a bed of tennis balls"),
      nixus(3, "NIXUS One opening to reveal the ball"),
      nixus(4, "NIXUS One display and cap detail"),
      nixus(5, "NIXUS One cap details"),
      nixus(6, "NIXUS One floating in a clean studio"),
      nixus(7, "NIXUS One glowing at night"),
      nixus(8, "NIXUS One display modes"),
      nixus(9, "NIXUS One details"),
    ],
  },
];

// On Vercel preview deployments, show bundled projects that are not in the
// database yet, so they can be reviewed before importing them in production.
export const SHOW_BUNDLED_PREVIEW = process.env.VERCEL_ENV === "preview";
