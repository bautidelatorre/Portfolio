"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { FULL_NAME, GMAIL_COMPOSE_HREF, LOCATION, SECTIONS } from "./constants";

export function TopBar({ role }: { role: string }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<string>("Home");

  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => el !== null
    );
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const match = SECTIONS.find((s) => s.id === entry.target.id);
            if (match) setCurrent(match.label);
          }
        }
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="mono-fade-down fixed top-0 left-0 z-40 flex w-full flex-col items-start gap-3 p-4 sm:flex-row sm:gap-[25px] sm:p-5">
      <div className="w-full bg-[#efefef] text-[#111] sm:w-[340px]">
        <div className="flex items-start gap-3 p-[10px]">
          <Image
            src="/foto-bautista.jpg"
            alt={`Portrait of ${FULL_NAME}`}
            width={100}
            height={100}
            className="h-[50px] w-[50px] object-cover grayscale"
            priority
          />
          <div className="pt-1">
            <p>{FULL_NAME}</p>
            <p className="mt-1 text-[#111]/50">{role}</p>
          </div>
        </div>

        <div
          className="grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
          style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
        >
          <nav className="overflow-hidden" aria-hidden={!open}>
            <ul className="flex flex-col px-[10px] pt-4 pb-2">
              {SECTIONS.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    tabIndex={open ? 0 : -1}
                    onClick={() => setOpen(false)}
                    className="mono-roll block py-1 text-[28px] leading-none tracking-[-0.03em] sm:text-[32px]"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="flex items-center justify-between px-[10px] pt-4 pb-[10px]">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="flex items-center gap-1.5 uppercase"
          >
            Menu
            <span
              aria-hidden="true"
              className="inline-block text-[15px] leading-none transition-transform duration-300"
              style={{ transform: open ? "rotate(45deg)" : "none" }}
            >
              +
            </span>
          </button>
          <a
            href={GMAIL_COMPOSE_HREF}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#111]/50 transition hover:text-[#111]"
          >
            Start a project
          </a>
        </div>
      </div>

      <div className="hidden flex-1 mix-blend-difference sm:block">
        <p key={current} className="mono-fade-in text-white">
          {current}
        </p>
      </div>
      <div className="hidden w-1/4 mix-blend-difference sm:block">
        <p className="text-white/50">{LOCATION}</p>
      </div>
    </header>
  );
}
