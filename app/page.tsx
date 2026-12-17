import { Suspense } from "react";
import { getProjects } from "@/lib/actions/projects";
import { getSiteSettings } from "@/lib/actions/settings";
import { placeholderProjects } from "@/lib/placeholder-data";
import { BUNDLED_PROJECTS, SHOW_BUNDLED_PREVIEW, isLegacyVersion } from "@/lib/behance-imports";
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
import { EnterGate } from "@/components/site/mono/EnterGate";
import { NicheIndex } from "@/components/site/mono/NicheIndex";
import { getNicheConfig } from "@/lib/actions/niches";
import { projectNiches, resolvedNiches } from "@/lib/niches";

export default async function Home() {
  const [projects, settings, nicheConfig] = await Promise.all([
    getProjects(),
    getSiteSettings(),
    getNicheConfig(),
  ]);
  if (SHOW_BUNDLED_PREVIEW) {
    for (const p of BUNDLED_PROJECTS) {
      const i = projects.findIndex((row) => row.slug === p.slug);
      if (i === -1) projects.push({ ...p, id: `bundled-${p.slug}` });
      else if (isLegacyVersion(p, projects[i].images)) {
        projects[i] = { ...projects[i], images: p.images };
      }
    }
  }
  const visibleProjects = projects.length > 0 ? projects : placeholderProjects;
  const copy = { ...DEFAULT_SITE_COPY, ...settings.siteCopy };
  const niches = resolvedNiches(nicheConfig)
    .filter((n) => !n.hidden)
    .map((n) => ({
      slug: n.slug,
      label: n.label,
      blurb: n.blurb,
      projects: visibleProjects.filter((p) => projectNiches(p, nicheConfig).includes(n.slug)),
    }))
    .filter((n) => n.projects.length > 0);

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
        <EnterGate role={roleFromHeadline(copy.heroHeadline)} />
        <Suspense fallback={null}>
          <ProjectGallery projects={visibleProjects} />
        </Suspense>
      </div>
    </PanelProvider>
  );
}
