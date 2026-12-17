"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { FULL_NAME, LOCATION, SECTIONS } from "./constants";
import { usePanel } from "./PanelContext";

export function TopBar({ role }: { role: string }) {
  const [open, setOpen] = useState(false);
  const { panel, setPanel } = usePanel();
  const current = SECTIONS.find((s) => s.id === panel)?.label ?? "Home";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="mono-fade-down fixed top-0 left-0 z-40 flex w-full flex-col items-start gap-3 bg-gradient-to-b from-black/85 via-black/50 to-transparent p-3 pb-6 sm:flex-row sm:gap-[25px] sm:bg-none sm:p-5">
      <div className="w-full rounded-[2px] bg-[#efefef] text-[#111] sm:w-[340px]">
        <div className="flex items-center gap-2.5 p-[6px] sm:items-start sm:gap-3 sm:p-[10px]">
          <Image
            src="/foto-bautista.jpg"
            alt={`Portrait of ${FULL_NAME}`}
            width={100}
            height={100}
            className="h-8 w-8 rounded-[2px] object-cover grayscale sm:h-[50px] sm:w-[50px]"
            priority
          />
          <div className="min-w-0 sm:pt-1">
            <p className="truncate">{FULL_NAME}</p>
            <p className="mt-1 hidden text-[#111]/50 sm:block">{role}</p>
          </div>
          {/* Phones: one slim bar, the menu toggle sits next to the name */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="ml-auto flex shrink-0 items-center gap-1.5 px-1 uppercase sm:hidden"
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
        </div>

        <div
          className="grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
          style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
        >
          <nav className="overflow-hidden" aria-hidden={!open}>
            <ul className="flex flex-col px-[10px] pt-2 pb-3 sm:pt-4 sm:pb-2">
              {SECTIONS.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    tabIndex={open ? 0 : -1}
                    onClick={() => {
                      setPanel(s.id);
                      setOpen(false);
                    }}
                    className={`mono-roll block py-1 text-left text-[28px] leading-none tracking-[-0.03em] sm:text-[32px] ${
                      panel === s.id ? "opacity-40" : ""
                    }`}
                  >
                    {s.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="hidden items-center justify-between px-[10px] pt-4 pb-[10px] sm:flex">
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
          <button
            type="button"
            onClick={() => {
              setPanel("contact");
              setOpen(false);
            }}
            className="text-[#111]/50 uppercase transition hover:text-[#111]"
          >
            Start a project
          </button>
        </div>
      </div>

      {/* Phones: every section as a tab row, so it's always clear where you are */}
      <nav className={`-mx-4 flex w-[calc(100%+2rem)] gap-5 overflow-x-auto px-4 transition-opacity [scrollbar-width:none] sm:hidden ${open ? "pointer-events-none opacity-0" : ""}`}>
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              setPanel(s.id);
              setOpen(false);
            }}
            className={`shrink-0 border-b pb-1 uppercase transition ${
              panel === s.id ? "border-white text-white" : "border-transparent text-white/50"
            }`}
          >
            {s.label}
          </button>
        ))}
      </nav>

      <nav className="hidden flex-1 gap-5 mix-blend-difference sm:flex">
        {(["home", "niche"] as const).map((id) => {
          const label = SECTIONS.find((x) => x.id === id)!.label;
          const active = panel === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setPanel(id);
                setOpen(false);
              }}
              className={`uppercase transition ${active ? "text-white" : "text-white/50 hover:text-white"}`}
            >
              {label}
            </button>
          );
        })}
        {panel !== "home" && panel !== "niche" && (
          <p key={current} className="mono-fade-in text-white">
            {current}
          </p>
        )}
      </nav>
      <div className="hidden w-1/4 mix-blend-difference sm:block">
        <p className="text-white/50">{LOCATION}</p>
      </div>
    </header>
  );
}
