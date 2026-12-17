import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicProjects, publicNiches } from "@/lib/site-data";
import { OpenNiche } from "./OpenNiche";

type Props = { params: Promise<{ slug: string }> };

// Shareable niche link (/niche/<slug>): link previews get the niche's own card,
// and visitors land on the Niche panel of the home page.
async function findNiche(slug: string) {
  const { projects, nicheConfig } = await getPublicProjects();
  return publicNiches(projects, nicheConfig).find((n) => n.slug === slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const niche = await findNiche((await params).slug);
  if (!niche) return {};
  const title = `${niche.label} — Bautista de la Torre`;
  const description = niche.blurb || `${niche.projects.length} ${niche.label.toLowerCase()} projects.`;
  const image = `/api/og?niche=${encodeURIComponent(niche.slug)}`;
  return {
    title,
    description,
    openGraph: { title, description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function NichePage({ params }: Props) {
  const { slug } = await params;
  const niche = await findNiche(slug);
  if (!niche) notFound();
  return (
    <div className="mono-site flex items-center justify-center">
      <OpenNiche slug={slug} />
      <a href={`/#niche/${slug}`} className="text-white/60">
        {niche.label} →
      </a>
    </div>
  );
}
