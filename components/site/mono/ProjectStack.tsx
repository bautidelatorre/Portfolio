"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/types";

const STEP_VH = 70; // scroll distance (in vh) per project

export function ProjectStack({ projects }: { projects: Project[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const target = useRef(0);
  const [pos, setPos] = useState(0);
  const count = projects.length;

  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const scrollable = el.offsetHeight - window.innerHeight;
      const progress = scrollable > 0 ? -el.getBoundingClientRect().top / scrollable : 0;
      target.current = Math.min(Math.max(progress, 0), 1) * Math.max(count - 1, 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    let raf = 0;
    let current = 0;
    const tick = () => {
      current += (target.current - current) * 0.12;
      if (Math.abs(target.current - current) < 0.0005) current = target.current;
      setPos((prev) => (Math.abs(prev - current) > 0.0001 ? current : prev));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [count]);

  function goTo(index: number) {
    const el = sectionRef.current;
    if (!el) return;
    const scrollable = el.offsetHeight - window.innerHeight;
    const top = el.offsetTop + (count > 1 ? (index / (count - 1)) * scrollable : 0);
    window.scrollTo({ top, behavior: "smooth" });
  }

  const active = Math.round(pos);

  return (
    <section
      id="home"
      ref={sectionRef}
      aria-label="Projects"
      style={{ height: `${100 + STEP_VH * Math.max(count - 1, 0)}vh` }}
      className="relative"
    >
      <div className="sticky top-0 h-screen overflow-hidden">
        {/* Cards */}
        <div className="absolute inset-0 flex items-center justify-center [perspective:1400px]">
          <div className="relative aspect-[4/3] w-[78vw] sm:w-[46vw] lg:w-[38vw] lg:max-w-[620px]">
            {projects.map((project, i) => {
              const d = i - pos;
              const cover = project.images[0];
              const gone = d < 0;
              const y = gone ? d * 110 : -d * 7; // vh when gone, % otherwise
              const scale = gone ? 1 + -d * 0.04 : 1 - d * 0.07;
              const opacity = gone
                ? Math.min(Math.max(1 + (d + 0.35) * 2.5, 0), 1)
                : d > 4
                  ? 0
                  : 1;
              const brightness = gone ? 1 : Math.max(1 - d * 0.22, 0.2);
              return (
                <Link
                  key={project.id}
                  href={`?project=${project.slug}`}
                  scroll={false}
                  tabIndex={i === active ? 0 : -1}
                  aria-label={`Open ${project.title}`}
                  className="absolute inset-0 block overflow-hidden bg-[#111] will-change-transform"
                  style={{
                    transform: gone
                      ? `translate3d(0, ${y}vh, 0) rotateX(${d * -18}deg) scale(${scale})`
                      : `translate3d(0, ${y}%, ${-d * 60}px) scale(${scale})`,
                    opacity,
                    zIndex: 100 - i,
                    filter: `brightness(${brightness})`,
                    pointerEvents: i === active ? "auto" : "none",
                  }}
                >
                  {cover?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cover.url}
                      alt={cover.alt}
                      draggable={false}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-white/30">
                      {project.title}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Name labels (left) */}
        <ul className="absolute top-1/2 left-5 z-[150] hidden -translate-y-1/2 flex-col gap-1.5 md:flex">
          {projects.map((project, i) => (
            <li key={project.id}>
              <button
                type="button"
                onClick={() => goTo(i)}
                className={`relative pl-4 text-left transition-colors duration-300 ${
                  i === active ? "text-white" : "text-white/35 hover:text-white/70"
                }`}
              >
                <svg
                  width="8"
                  height="10"
                  viewBox="0 0 8 10"
                  aria-hidden="true"
                  className="absolute top-1/2 left-0 -mt-[5px] transition-opacity duration-300"
                  style={{ opacity: i === active ? 1 : 0 }}
                >
                  <path d="M0 0 L8 5 L0 10 Z" fill="currentColor" />
                </svg>
                {project.title}
              </button>
            </li>
          ))}
        </ul>

        {/* Category labels (right) */}
        <ul className="absolute top-1/2 right-5 z-[150] hidden -translate-y-1/2 flex-col items-end gap-1.5 md:flex">
          {projects.map((project, i) => (
            <li key={project.id}>
              <button
                type="button"
                onClick={() => goTo(i)}
                className={`relative pr-4 text-right transition-colors duration-300 ${
                  i === active ? "text-white" : "text-white/35 hover:text-white/70"
                }`}
              >
                {project.tags[0] ?? "Project"}
                <svg
                  width="8"
                  height="10"
                  viewBox="0 0 8 10"
                  aria-hidden="true"
                  className="absolute top-1/2 right-0 -mt-[5px] transition-opacity duration-300"
                  style={{ opacity: i === active ? 1 : 0 }}
                >
                  <path d="M8 0 L0 5 L8 10 Z" fill="currentColor" />
                </svg>
              </button>
            </li>
          ))}
        </ul>

        {/* Active caption (mobile + counter) */}
        <div className="absolute bottom-16 left-0 z-[150] flex w-full items-end justify-between px-4 sm:px-5">
          <div className="md:hidden">
            <p className="text-white">{projects[active]?.title}</p>
            <p className="text-white/50">{projects[active]?.tags[0]}</p>
          </div>
          <p className="text-white/50 md:mx-auto">
            {String(active + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </p>
          <p className="hidden text-white/50 md:block md:absolute md:right-5">Scroll</p>
        </div>
      </div>
    </section>
  );
}
