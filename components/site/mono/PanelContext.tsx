"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { SECTIONS } from "./constants";

export type PanelId = (typeof SECTIONS)[number]["id"];

const PanelContext = createContext<{
  panel: PanelId;
  setPanel: (p: PanelId) => void;
}>({ panel: "home", setPanel: () => {} });

export function usePanel() {
  return useContext(PanelContext);
}

function panelFromHash(): PanelId {
  const id = window.location.hash.replace("#", "");
  return (SECTIONS.find((s) => s.id === id)?.id ?? "home") as PanelId;
}

export function PanelProvider({ children }: { children: React.ReactNode }) {
  const [panel, setPanelState] = useState<PanelId>("home");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync from URL on mount
    setPanelState(panelFromHash());
    const onHash = () => setPanelState(panelFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // The home panel is a fixed, non-scrolling stage.
  useEffect(() => {
    const root = document.documentElement;
    root.style.overflow = panel === "home" ? "hidden" : "";
    window.scrollTo(0, 0);
    return () => {
      root.style.overflow = "";
    };
  }, [panel]);

  function setPanel(p: PanelId) {
    const url = p === "home" ? window.location.pathname + window.location.search : `#${p}`;
    window.history.replaceState(null, "", url);
    setPanelState(p);
  }

  return <PanelContext.Provider value={{ panel, setPanel }}>{children}</PanelContext.Provider>;
}

export function Panel({ id, children }: { id: PanelId; children: React.ReactNode }) {
  const { panel } = usePanel();
  if (panel !== id) return null;
  return <div className="mono-fade-in">{children}</div>;
}
