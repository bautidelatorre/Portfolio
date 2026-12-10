import { Suspense } from "react";
import { getProjects } from "@/lib/actions/projects";
import { getSiteSettings } from "@/lib/actions/settings";
import { placeholderProjects } from "@/lib/placeholder-data";
import { DEFAULT_SITE_COPY } from "@/lib/db/schema";
import { TopBar } from "@/components/site/mono/TopBar";
import { ProjectCarousel } from "@/components/site/mono/ProjectCarousel";
import { WorkIndex } from "@/components/site/mono/WorkIndex";
import { AboutMono } from "@/components/site/mono/AboutMono";
import { ContactMono } from "@/components/site/mono/ContactMono";
import { FooterBar } from "@/components/site/mono/FooterBar";
import { MonoProjectModal } from "@/components/site/mono/MonoProjectModal";
import { roleFromHeadline } from "@/components/site/mono/constants";

export default async function Home() {
  const [projects, settings] = await Promise.all([
    getProjects(),
    getSiteSettings(),
  ]);
  const visibleProjects = projects.length > 0 ? projects : placeholderProjects;
  const copy = { ...DEFAULT_SITE_COPY, ...settings.siteCopy };
  const visible = new Set(
    settings.sectionOrder.filter((s) => s.visible).map((s) => s.key)
  );

  return (
    <div className="mono-site w-full flex-1">
      <TopBar role={roleFromHeadline(copy.heroHeadline)} />
      <main className="flex-1">
        <ProjectCarousel projects={visibleProjects} />
        {visible.has("projects") && <WorkIndex projects={visibleProjects} />}
        {visible.has("about") && <AboutMono copy={copy} />}
        {visible.has("contact") && <ContactMono copy={copy} />}
      </main>
      <FooterBar name={copy.footerName} />
      <Suspense fallback={null}>
        <MonoProjectModal projects={visibleProjects} />
      </Suspense>
    </div>
  );
}
