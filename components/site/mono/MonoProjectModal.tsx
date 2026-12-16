"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Project } from "@/lib/types";

export function MonoProjectModal({ projects }: { projects: Project[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const slug = searchParams.get("project");
  const project = projects.find((p) => p.slug === slug) ?? null;
  const [imageState, setImageState] = useState({ slug, index: 0 });
  const imageIndex = imageState.slug === slug ? imageState.index : 0;
  const setImageIndex = (next: number | ((i: number) => number)) =>
    setImageState({
      slug,
      index: typeof next === "function" ? next(imageIndex) : next,
    });
  const dragStartX = useRef<number | null>(null);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, imageIndex]);

  if (!project) return null;

  function close() {
    router.push("?", { scroll: false });
  }

  function step(delta: number) {
    const count = project!.images.length;
    if (count < 2) return;
    setImageIndex((i) => (i + delta + count) % count);
  }

  const image = project.images[imageIndex];
  const hasMultiple = project.images.length > 1;

  function onPointerDown(e: React.PointerEvent) {
    dragStartX.current = e.clientX;
  }

  function onPointerUp(e: React.PointerEvent) {
    if (dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(delta) < 40) return;
    step(delta < 0 ? 1 : -1);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      onClick={close}
    >
      <div
        className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-[2px] bg-[#0b0b0b] text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="relative flex min-h-64 touch-pan-y items-center justify-center bg-[#111] select-none"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
        >
          {image?.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image.url}
              alt={image.alt}
              draggable={false}
              className="max-h-[70vh] w-full object-contain"
            />
          ) : (
            <span className="text-white/40">Image coming soon</span>
          )}

          {hasMultiple && (
            <>
              <button
                onClick={() => step(-1)}
                className="absolute top-1/2 left-3 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[2px] bg-[#efefef] text-lg leading-none text-[#111]"
                aria-label="Previous image"
              >
                ‹
              </button>
              <button
                onClick={() => step(1)}
                className="absolute top-1/2 right-3 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[2px] bg-[#efefef] text-lg leading-none text-[#111]"
                aria-label="Next image"
              >
                ›
              </button>
            </>
          )}

          {hasMultiple && (
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
              {project.images.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setImageIndex(i)}
                  className={`h-2 w-2 rounded-full ${
                    i === imageIndex ? "bg-white" : "bg-white/30"
                  }`}
                  aria-label={`View image ${i + 1}`}
                />
              ))}
            </div>
          )}

          <button
            onClick={close}
            className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-[2px] bg-[#efefef] text-lg leading-none text-[#111]"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="p-5">
          <div className="flex flex-wrap gap-2">
            {project.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-[2px] border border-white/20 px-2 py-1 text-white/60"
              >
                {tag}
              </span>
            ))}
          </div>
          <h3 className="mt-4 text-[22px] tracking-[-0.03em]">{project.title}</h3>
          <p className="mt-3 max-w-2xl leading-relaxed text-white/55 normal-case">{project.description}</p>
          {project.externalUrl && (
            <a
              href={project.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-block rounded-[2px] bg-[#efefef] px-4 py-2.5 text-[#111] transition hover:bg-white"
            >
              View project ↗
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
