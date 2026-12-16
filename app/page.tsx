import { Suspense } from "react";
import { getProjects } from "@/lib/actions/projects";
import { getSiteSettings } from "@/lib/actions/settings";
import { placeholderProjects } from "@/lib/placeholder-data";
import { DEFAULT_SITE_COPY } from "@/lib/db/schema";
import { TopBar } from "@/components/site/mono/TopBar";
import { ProjectCarousel } from "@/components/site/mono/ProjectCarousel";
import { WorkIndex } from "@/components/site/mono/WorkIndex";
import { AboutMono } from "@/components/site/mono/AboutMono";
import { BriefPanel } from "@/components/site/mono/BriefPanel";
import { FooterBar } from "@/components/site/mono/FooterBar";
import { MonoProjectModal } from "@/components/site/mono/MonoProjectModal";
import { roleFromHeadline } from "@/components/site/mono/constants";
import { Panel, PanelProvider } from "@/components/site/mono/PanelContext";
import { EnterGate } from "@/components/site/mono/EnterGate";

export default async function Home() {
  const [projects, settings] = await Promise.all([
    getProjects(),
    getSiteSettings(),
  ]);
  const visibleProjects = projects.length > 0 ? projects : placeholderProjects;
  const copy = { ...DEFAULT_SITE_COPY, ...settings.siteCopy };

  return (
    <PanelProvider>
      <div className="mono-site w-full flex-1">
        <TopBar role={roleFromHeadline(copy.heroHeadline)} />
        <main className="flex-1">
          <ProjectCarousel projects={visibleProjects} />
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
          <MonoProjectModal projects={visibleProjects} />
        </Suspense>
      </div>
    </PanelProvider>
  );
}
