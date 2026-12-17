import Link from "next/link";
import type { Project } from "@/lib/types";
import { MobileProjectGrid } from "./MobileProjectGrid";

export function WorkIndex({ projects }: { projects: Project[] }) {
  return (
    <section id="work" className="px-4 pt-28 sm:pt-44 pb-32 sm:px-5">
      <div className="mb-6 flex justify-between text-white/50">
        <p>Index</p>
        <p>{String(projects.length).padStart(2, "0")} Projects</p>
      </div>
      <MobileProjectGrid projects={projects} />
      <ul className="hidden border-t border-white/15 sm:block">
        {projects.map((project, i) => {
          const cover = project.images[0];
          return (
            <li key={project.id} className="border-b border-white/15">
              <Link
                href={`?project=${project.slug}`}
                scroll={false}
                className="group grid grid-cols-[2.5rem_1fr] items-center gap-x-4 py-4 sm:grid-cols-[4rem_1fr_1fr_auto]"
              >
                <span className="text-white/50">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-white transition-transform duration-300 group-hover:translate-x-2">
                  {project.title}
                </span>
                <span className="col-start-2 text-white/50 sm:col-start-auto">
                  {project.tags.join(" / ")}
                </span>
                <span className="relative hidden h-14 w-20 overflow-hidden rounded-[2px] sm:block">
                  {cover?.url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cover.url}
                      alt=""
                      className="h-full w-full object-cover opacity-0 grayscale transition duration-500 group-hover:opacity-100 group-hover:grayscale-0"
                    />
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
