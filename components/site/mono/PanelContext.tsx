"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { SECTIONS } from "./constants";
import { unlockAudio } from "./clickSound";

export type PanelId = (typeof SECTIONS)[number]["id"];

const PanelContext = createContext<{
  panel: PanelId;
  sub: string | null; // e.g. the niche in #niche/furniture-design
  setPanel: (p: PanelId, sub?: string | null) => void;
}>({ panel: "home", sub: null, setPanel: () => {} });

export function usePanel() {
  return useContext(PanelContext);
}

function readHash(): { panel: PanelId; sub: string | null } {
  const [id, sub] = window.location.hash.replace("#", "").split("/");
  const panel = (SECTIONS.find((s) => s.id === id)?.id ?? "home") as PanelId;
  return { panel, sub: panel !== "home" && sub ? decodeURIComponent(sub) : null };
}

export function PanelProvider({ children }: { children: React.ReactNode }) {
  const [{ panel, sub }, setState] = useState<{ panel: PanelId; sub: string | null }>({
    panel: "home",
    sub: null,
  });

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync from URL on mount
    setState(readHash());
    const onHash = () => setState(readHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // Browsers only allow sound after a user gesture: the first click, tap or
  // key press anywhere on the site turns the click sound on.
  useEffect(() => {
    const events = ["pointerdown", "keydown", "touchend"] as const;
    const unlock = () => {
      unlockAudio();
      events.forEach((e) => window.removeEventListener(e, unlock));
    };
    events.forEach((e) => window.addEventListener(e, unlock));
    return () => events.forEach((e) => window.removeEventListener(e, unlock));
  }, []);

  // The home panel is a fixed, non-scrolling stage.
  useEffect(() => {
    const root = document.documentElement;
    root.style.overflow = panel === "home" ? "hidden" : "";
    window.scrollTo(0, 0);
    return () => {
      root.style.overflow = "";
    };
  }, [panel, sub]);

  function setPanel(p: PanelId, next: string | null = null) {
    const url =
      p === "home" ? window.location.pathname + window.location.search : `#${p}${next ? `/${next}` : ""}`;
    window.history.replaceState(null, "", url);
    setState({ panel: p, sub: next });
  }

  return <PanelContext.Provider value={{ panel, sub, setPanel }}>{children}</PanelContext.Provider>;
}

export function Panel({ id, children }: { id: PanelId; children: React.ReactNode }) {
  const { panel } = usePanel();
  if (panel !== id) return null;
  return <div className="mono-fade-in">{children}</div>;
}
