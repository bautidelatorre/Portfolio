import type { Metadata } from "next";
import { Suspense } from "react";
import { getSiteSettings } from "@/lib/actions/settings";
import { getPublicProjects, publicNiches } from "@/lib/site-data";
import { DEFAULT_SITE_COPY } from "@/lib/db/schema";
import { TopBar } from "@/components/site/mono/TopBar";
import { ProjectCarousel } from "@/components/site/mono/ProjectCarousel";
import { WorkIndex } from "@/components/site/mono/WorkIndex";
import { AboutMono } from "@/components/site/mono/AboutMono";
import { BriefPanel } from "@/components/site/mono/BriefPanel";
import { FooterBar } from "@/components/site/mono/FooterBar";
import { ProjectGallery } from "@/components/site/mono/ProjectGallery";
import { roleFromHeadline } from "@/components/site/mono/constants";
import { Panel, PanelProvider } from "@/components/site/mono/PanelContext";
import { NicheIndex } from "@/components/site/mono/NicheIndex";

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// A shared "?project=<slug>" link gets that project's title and cover card.
export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const slug = (await searchParams).project;
  if (typeof slug !== "string") return {};
  const { projects } = await getPublicProjects();
  const project = projects.find((p) => p.slug === slug);
  if (!project) return {};
  const title = `${project.title} — Bautista de la Torre`;
  const description = project.description.slice(0, 200) || project.tags.join(" / ");
  const image = `/api/og?project=${encodeURIComponent(project.slug)}`;
  return {
    title,
    description,
    openGraph: { title, description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function Home() {
  const [{ projects: visibleProjects, nicheConfig }, settings] = await Promise.all([
    getPublicProjects(),
    getSiteSettings(),
  ]);
  const copy = { ...DEFAULT_SITE_COPY, ...settings.siteCopy };
  const niches = publicNiches(visibleProjects, nicheConfig);

  return (
    <PanelProvider>
      <div className="mono-site w-full flex-1">
        <TopBar role={roleFromHeadline(copy.heroHeadline)} />
        <main className="flex-1">
          <ProjectCarousel projects={visibleProjects} />
          <Panel id="niche">
            <NicheIndex niches={niches} />
          </Panel>
          <Panel id="work">
            <WorkIndex projects={visibleProjects} />
          </Panel>
          <Panel id="about">
            <AboutMono copy={copy} />
          </Panel>
          <Panel id="contact">
            <BriefPanel />
          </Panel>
        </main>
        <FooterBar name={copy.footerName} />
        <Suspense fallback={null}>
          <ProjectGallery projects={visibleProjects} />
        </Suspense>
      </div>
    </PanelProvider>
  );
}
