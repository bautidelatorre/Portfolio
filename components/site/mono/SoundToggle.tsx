"use client";

import { useState } from "react";
import { setSoundEnabled, unlockAudio } from "./clickSound";

export function SoundToggle() {
  const [on, setOn] = useState(true);
  return (
    <button
      type="button"
      onClick={() => {
        const next = !on;
        setOn(next);
        setSoundEnabled(next);
        if (next) unlockAudio();
      }}
      className="text-white/50 transition hover:text-white"
      aria-pressed={on}
    >
      Sound {on ? "on" : "off"}
    </button>
  );
}
