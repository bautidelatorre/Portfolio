"use client";

import { isVideo, videoPoster } from "@/lib/media";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/types";
import { AI_CMF_NOTE, aiCmfCaption } from "@/lib/ai-cmf-captions";

export function ProjectGallery({ projects }: { projects: Project[] }) {
  const searchParams = useSearchParams();
  const slug = searchParams.get("project");
  const project = projects.find((p) => p.slug === slug) ?? null;

  if (!project) return null;
  return (
    <Gallery
      key={project.slug}
      project={project}
      onClose={() => window.history.pushState(null, "", window.location.pathname + window.location.hash)}
    />
  );
}

// Projects shown as "pages" of 4 (2×2) instead of one big image per screen:
// their images are small AI outputs that look soft at full size.
const GRID_PROJECTS = new Set(["ai-cmf-color-variations"]);

// One continuous column of the project's images, scrolled natively by the
// browser (the smoothest option on every device), with the info to the side.
function Gallery({ project, onClose }: { project: Project; onClose: () => void }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  // An image whose alt starts with "Cover (carousel only)" is used as the home
  // carousel cover but left out of the project view.
  const images = project.images.filter(
    (im) => im.url && !im.alt.startsWith("Cover (carousel only)")
  );
  const grid = GRID_PROJECTS.has(project.slug);
  // Grid projects: the videos open the project on a page of their own, then
  // the images in pages of 4.
  const videos = grid ? images.filter((im) => isVideo(im.url)) : [];
  const stills = grid ? images.filter((im) => !isVideo(im.url)) : [];
  const pages: (typeof images)[] = videos.length > 0 ? [videos] : [];
  for (let i = 0; i < stills.length; i += 4) pages.push(stills.slice(i, i + 4));
  const total = grid ? pages.length : images.length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      window.setTimeout(onClose, 0);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    scrollRef.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  // Counter: whichever image crosses the middle of the screen.
  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setIndex(Number((entry.target as HTMLElement).dataset.index));
        }
      },
      { root, rootMargin: "-50% 0px -50% 0px" }
    );
    root.querySelectorAll("[data-index]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="mono-fade-in fixed inset-0 z-50 bg-black">
      <div
        ref={scrollRef}
        tabIndex={-1}
        className="h-full overflow-y-auto overscroll-contain outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {grid ? (
          <div className="mx-auto flex flex-col gap-[6vh] py-[22vh] md:py-[8vh]">
            {pages.map((page, pi) => (
              <div
                key={pi}
                data-index={pi}
                className={`mx-auto grid w-[92vw] grid-cols-2 gap-[6px] ${
                  page.every((im) => isVideo(im.url))
                    ? "md:w-[min(calc(84vh*9/16*2+6px),60vw)]"
                    : "md:w-[min(calc(84vh*1.5/2+6px),60vw)]"
                }`}
              >
                {page.map((im, i) => (
                  <div
                    key={i}
                    className={`relative overflow-hidden rounded-[2px] bg-white/[0.04] ${
                      isVideo(im.url) ? "aspect-[9/16]" : "aspect-[3/4]"
                    }`}
                  >
                    {isVideo(im.url) ? (
                      <video
                        src={im.url}
                        poster={videoPoster(im.url)}
                        aria-label={im.alt}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        className="absolute inset-0 h-full w-full object-contain"
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={im.url}
                        alt={im.alt}
                        loading={pi < 1 ? "eager" : "lazy"}
                        decoding="async"
                        draggable={false}
                        className="absolute inset-0 h-full w-full select-none object-contain"
                      />
                    )}
                    {aiCmfCaption(im.url) && (
                      <span
                        className={`absolute bottom-1.5 left-1.5 max-w-[calc(100%-12px)] rounded-[2px] px-1.5 py-1 text-[9px] leading-tight normal-case sm:bottom-2 sm:left-2 sm:text-[11px] ${
                          aiCmfCaption(im.url)!.startsWith("Reference")
                            ? "bg-[#efefef] text-[#111]"
                            : "bg-black/75 text-white"
                        }`}
                      >
                        {aiCmfCaption(im.url)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        ) : (
        <div className="mx-auto flex w-[86vw] flex-col py-[30vh] md:w-[min(40vw,760px)]">
          {images.map((im, i) => (
            <div key={i} data-index={i} className="relative">
              {isVideo(im.url) ? (
                <video
                  src={im.url}
                  poster={videoPoster(im.url)}
                  aria-label={im.alt}
                  autoPlay
                  muted
                  loop
                  playsInline
                  controls
                  preload="metadata"
                  className="mx-auto block h-auto max-h-[86vh] w-auto max-w-full"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={im.url}
                  alt={im.alt}
                  loading={i < 2 ? "eager" : "lazy"}
                  decoding="async"
                  draggable={false}
                  className="block h-auto w-full select-none"
                />
              )}
            </div>
          ))}
          {images.length === 0 && <p className="py-20 text-center text-white/50">No images yet</p>}
        </div>
        )}
      </div>

      {/* Soft fade at top and bottom so images glide in and out */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black to-transparent" />

      {/* Project info, to the side */}
      <aside className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black via-black/85 to-transparent px-4 pt-20 pb-16 md:inset-x-auto md:top-1/2 md:bottom-auto md:left-5 md:max-w-[min(26vw,340px)] md:-translate-y-1/2 md:bg-none md:p-0">
        <div className="pointer-events-auto">
          <div className="flex flex-wrap gap-2">
            {project.tags.map((tag) => (
              <span key={tag} className="rounded-[2px] border border-white/20 px-2 py-1 text-white/60">
                {tag}
              </span>
            ))}
          </div>
          <h2 className="mt-4 text-[20px] leading-[1.15] tracking-[-0.03em] sm:text-[24px]">{project.title}</h2>
          <p className="mt-3 hidden leading-relaxed text-white/55 normal-case md:block">{project.description}</p>
          {project.slug === "ai-cmf-color-variations" && (
            <p className="mt-3 hidden leading-relaxed text-white/80 normal-case md:block">{AI_CMF_NOTE}</p>
          )}
          {project.externalUrl && (
            <a
              href={project.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-block rounded-[2px] bg-[#efefef] px-3 py-2 text-[#111] transition hover:bg-white"
            >
              View on {project.externalUrl.includes("instagram.com") ? "Instagram" : "Behance"} ↗
            </a>
          )}
        </div>
      </aside>

      <button
        type="button"
        onClick={onClose}
        className="absolute top-5 right-5 z-10 flex items-center gap-2 rounded-[2px] bg-[#efefef] px-3 py-2 text-[#111] transition hover:bg-white"
      >
        Close <span aria-hidden="true">×</span>
      </button>
      <p className="pointer-events-none absolute right-5 bottom-16 z-10 text-white/50 md:top-1/2 md:bottom-auto md:-translate-y-1/2">
        {String(index + 1).padStart(2, "0")} / {String(Math.max(total, 1)).padStart(2, "0")}
      </p>
    </div>
  );
}
