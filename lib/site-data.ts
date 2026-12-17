import { getProjects } from "@/lib/actions/projects";
import { getNicheConfig } from "@/lib/actions/niches";
import { placeholderProjects } from "@/lib/placeholder-data";
import { BUNDLED_PROJECTS, SHOW_BUNDLED_PREVIEW, isLegacyVersion } from "@/lib/behance-imports";
import { projectNiches, resolvedNiches, type NicheConfig } from "@/lib/niches";
import type { Project } from "@/lib/types";

export type PublicNiche = { slug: string; label: string; blurb: string; projects: Project[] };

// Projects and niches exactly as the public site shows them.
export async function getPublicProjects(): Promise<{ projects: Project[]; nicheConfig: NicheConfig }> {
  const [projects, nicheConfig] = await Promise.all([getProjects(), getNicheConfig()]);
  if (SHOW_BUNDLED_PREVIEW) {
    for (const p of BUNDLED_PROJECTS) {
      const i = projects.findIndex((row) => row.slug === p.slug);
      if (i === -1) projects.push({ ...p, id: `bundled-${p.slug}` });
      else if (isLegacyVersion(p, projects[i].images)) {
        projects[i] = { ...projects[i], images: p.images };
      }
    }
  }
  return { projects: projects.length > 0 ? projects : placeholderProjects, nicheConfig };
}

export function publicNiches(projects: Project[], nicheConfig: NicheConfig): PublicNiche[] {
  return resolvedNiches(nicheConfig)
    .filter((n) => !n.hidden)
    .map((n) => ({
      slug: n.slug,
      label: n.label,
      blurb: n.blurb,
      projects: projects.filter((p) => projectNiches(p, nicheConfig).includes(n.slug)),
    }))
    .filter((n) => n.projects.length > 0);
}

// Carousel cover if the project has one, otherwise its first image.
export function projectCover(project: Project) {
  return (project.images.find((i) => i.alt === "Cover (carousel only)") ?? project.images[0])?.url;
}
