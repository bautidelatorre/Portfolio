"use client";

import Link from "next/link";
import type { Project } from "@/lib/types";
import { usePanel } from "./PanelContext";
import { MobileProjectGrid, coverOf } from "./MobileProjectGrid";
import { isVideo } from "@/lib/media";

export type NicheView = {
  slug: string;
  label: string;
  blurb: string;
  projects: Project[];
};

const cover = coverOf;

// Up to 4 images per niche card, never repeating an image across cards (a
// project can sit in several niches). Niches with fewer projects pick first;
// when a project's cover is taken, one of its other images is used.
function cardImages(niches: NicheView[]) {
  const used = new Set<string>();
  const out = new Map<string, string[]>();
  const order = [...niches].sort((a, b) => a.projects.length - b.projects.length);
  for (const n of order) {
    const urls: string[] = [];
    const max = Math.min(4, n.projects.length);
    const take = (url: string | undefined) => {
      if (!url || used.has(url) || isVideo(url) || urls.length >= max) return false;
      used.add(url);
      urls.push(url);
      return true;
    };
    for (const p of n.projects) take(cover(p));
    for (let round = 0; urls.length < max && round < 6; round++) {
      for (const p of n.projects) {
        const rest = p.images.map((im) => im.url).filter((u) => u !== cover(p));
        rest.slice(round * 3).some((u) => take(u));
      }
    }
    if (urls.length === 0) {
      const fallback = cover(n.projects[0]!);
      if (fallback) urls.push(fallback);
    }
    out.set(n.slug, urls);
  }
  return out;
}

function ProjectList({ projects, hash }: { projects: Project[]; hash: string }) {
  return (
    <>
    <MobileProjectGrid projects={projects} hash={hash} />
    <ul className="hidden border-t border-white/15 sm:block">
      {projects.map((project, i) => (
        <li key={project.id} className="border-b border-white/15">
          <Link
            href={`?project=${project.slug}${hash}`}
            scroll={false}
            className="group grid grid-cols-[2.5rem_1fr] items-center gap-x-4 py-4 sm:grid-cols-[4rem_1fr_1fr_auto]"
          >
            <span className="text-white/50">{String(i + 1).padStart(2, "0")}</span>
            <span className="text-white transition-transform duration-300 group-hover:translate-x-2">
              {project.title}
            </span>
            <span className="col-start-2 text-white/50 sm:col-start-auto">{project.tags.join(" / ")}</span>
            <span className="relative hidden h-14 w-20 overflow-hidden rounded-[2px] sm:block">
              {cover(project) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={cover(project)}
                  alt=""
                  className="h-full w-full object-cover opacity-0 grayscale transition duration-500 group-hover:opacity-100 group-hover:grayscale-0"
                />
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
    </>
  );
}

export function NicheIndex({ niches }: { niches: NicheView[] }) {
  const { sub, setPanel } = usePanel();
  const current = niches.find((n) => n.slug === sub);
  const images = cardImages(niches);

  const chips = (
    <div className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:mb-10 sm:flex-wrap sm:overflow-visible sm:px-0">
      <button
        type="button"
        onClick={() => setPanel("niche")}
        className={`shrink-0 rounded-[2px] border px-3 py-1.5 whitespace-nowrap transition ${
          !current ? "border-white bg-white text-[#111]" : "border-white/20 text-white/60 hover:text-white"
        }`}
      >
        All
      </button>
      {niches.map((n) => (
        <button
          key={n.slug}
          type="button"
          onClick={() => setPanel("niche", n.slug)}
          className={`shrink-0 rounded-[2px] border px-3 py-1.5 whitespace-nowrap transition ${
            current?.slug === n.slug
              ? "border-white bg-white text-[#111]"
              : "border-white/20 text-white/60 hover:text-white"
          }`}
        >
          {n.label} <span className="opacity-50">{n.projects.length}</span>
        </button>
      ))}
    </div>
  );

  if (current) {
    return (
      <section className="px-4 pt-28 sm:pt-44 pb-32 sm:px-5">
        {chips}
        <div className="mb-10 grid gap-4 md:grid-cols-[340px_1fr] md:gap-[25px]">
          <p className="text-white/50">Niche</p>
          <div>
            <h2 className="text-[34px] leading-none tracking-[-0.03em] sm:text-[56px]">{current.label}</h2>
            {current.blurb && <p className="mt-5 max-w-xl text-white/50 normal-case">{current.blurb}</p>}
          </div>
        </div>
        <div className="mb-6 flex justify-between text-white/50">
          <p>Index</p>
          <p>{String(current.projects.length).padStart(2, "0")} Projects</p>
        </div>
        <ProjectList projects={current.projects} hash={`#niche/${current.slug}`} />
        <button
          type="button"
          onClick={() => setPanel("contact")}
          className="mt-12 text-white/50 uppercase transition hover:text-white"
        >
          Start a {current.label.toLowerCase()} project →
        </button>
      </section>
    );
  }

  return (
    <section className="px-4 pt-28 sm:pt-44 pb-32 sm:px-5">
      <div className="mb-6 flex justify-between text-white/50">
        <p>Niche</p>
        <p>{String(niches.length).padStart(2, "0")} Niches</p>
      </div>
      {chips}
      <ul className="grid gap-[25px] sm:grid-cols-2 lg:grid-cols-3">
        {niches.map((n) => (
          <li key={n.slug}>
            <button type="button" onClick={() => setPanel("niche", n.slug)} className="group block w-full text-left">
              <div className="grid aspect-[4/3] grid-cols-2 grid-rows-2 gap-[2px] overflow-hidden rounded-[2px] bg-white/5">
                {(images.get(n.slug) ?? []).map((url, i, all) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={url}
                    src={url}
                    alt=""
                    className={`h-full w-full object-cover transition duration-700 group-hover:scale-[1.02] ${
                      all.length === 1 ? "col-span-2 row-span-2" : all.length === 2 ? "row-span-2" : all.length === 3 && i === 0 ? "row-span-2" : ""
                    }`}
                  />
                ))}
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-[15px] text-white transition-transform duration-300 group-hover:translate-x-2 sm:text-[12px]">{n.label}</span>
                <span className="text-white/50">{String(n.projects.length).padStart(2, "0")}</span>
              </div>
              {n.blurb && <p className="mt-1 text-white/50 normal-case">{n.blurb}</p>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
