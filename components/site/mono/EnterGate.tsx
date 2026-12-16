"use client";

import { useEffect, useState } from "react";
import { FULL_NAME } from "./constants";
import { playClick, unlockAudio } from "./clickSound";

const SEEN_KEY = "bdlt-entered";

// Browsers only allow sound after a click or key press, so the site opens
// on a short "Enter" screen whose click turns audio on.
export function EnterGate({ role }: { role: string }) {
  const [state, setState] = useState<"hidden" | "shown" | "leaving">("hidden");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read sessionStorage after mount
    if (!sessionStorage.getItem(SEEN_KEY)) setState("shown");
  }, []);

  useEffect(() => {
    if (state !== "shown") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") enter();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function enter() {
    unlockAudio();
    playClick();
    sessionStorage.setItem(SEEN_KEY, "1");
    setState("leaving");
    window.setTimeout(() => setState("hidden"), 700);
  }

  if (state === "hidden") return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-black transition-opacity duration-700"
      style={{ opacity: state === "leaving" ? 0 : 1 }}
    >
      <p>{FULL_NAME}</p>
      <p className="mt-1 text-white/50">{role}</p>
      <button
        type="button"
        onClick={enter}
        autoFocus
        className="group mt-10 flex items-center gap-3 rounded-[2px] bg-[#efefef] px-5 py-3 text-[#111] transition hover:bg-white"
      >
        Enter
        <span className="inline-block h-[6px] w-[6px] rounded-[1px] bg-[#111] transition group-hover:translate-x-1" aria-hidden="true" />
      </button>
      <p className="absolute bottom-5 text-white/40">Best with sound on</p>
    </div>
  );
}
