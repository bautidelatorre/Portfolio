import { SOCIAL_LINKS } from "./constants";
import { SoundToggle } from "./SoundToggle";

export function FooterBar({ name }: { name: string }) {
  return (
    <footer className="pointer-events-none fixed bottom-0 left-0 z-40 flex w-full items-end justify-between p-4 mix-blend-difference sm:p-5">
      <p className="text-white/50">
        {name} {new Date().getFullYear()}. All rights reserved
      </p>
      <ul className="pointer-events-auto flex gap-4">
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
