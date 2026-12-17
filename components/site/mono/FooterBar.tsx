import { SOCIAL_LINKS } from "./constants";
import { SoundToggle } from "./SoundToggle";

export function FooterBar({ name }: { name: string }) {
  return (
    <footer className="pointer-events-none fixed bottom-0 left-0 z-40 flex w-full items-end justify-between gap-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] whitespace-nowrap bg-gradient-to-t from-black/80 to-transparent pt-8 sm:bg-none sm:p-5 sm:mix-blend-difference">
      <p className="text-white/50">
        <span className="sm:hidden">© {new Date().getFullYear()}</span>
        <span className="hidden sm:inline">
          {name} {new Date().getFullYear()}. All rights reserved
        </span>
      </p>
      <ul className="pointer-events-auto flex gap-3 sm:gap-4">
        <li>
          <SoundToggle />
        </li>
        {SOCIAL_LINKS.map((link) => (
          <li key={link.label}>
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/50 transition hover:text-white"
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </footer>
  );
}
