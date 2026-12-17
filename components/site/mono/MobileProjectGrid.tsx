import Link from "next/link";
import type { Project } from "@/lib/types";

export function coverOf(project: Project) {
  return (project.images.find((i) => i.alt === "Cover (carousel only)") ?? project.images[0])?.url;
}

// Phones: projects as a two-column grid of covers instead of a plain list,
// so the page reads by image rather than as a column of text lines.
export function MobileProjectGrid({ projects, hash = "" }: { projects: Project[]; hash?: string }) {
  return (
    <ul className="grid grid-cols-2 gap-x-[10px] gap-y-6 sm:hidden">
      {projects.map((project, i) => {
        const cover = coverOf(project);
        return (
          <li key={project.id} className={projects.length % 2 === 1 && i === 0 ? "col-span-2" : ""}>
            <Link href={`?project=${project.slug}${hash}`} scroll={false} className="block">
              <div
                className={`overflow-hidden rounded-[2px] bg-white/5 ${
                  projects.length % 2 === 1 && i === 0 ? "aspect-[16/10]" : "aspect-[4/5]"
                }`}
              >
                {cover && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover" />
                )}
              </div>
              <div className="mt-2 flex gap-2">
                <span className="text-white/40">{String(i + 1).padStart(2, "0")}</span>
                <div className="min-w-0">
                  <p className="text-white">{project.title}</p>
                  <p className="mt-0.5 truncate text-white/50">{project.tags[0]}</p>
                </div>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
