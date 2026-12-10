import type { SiteCopy } from "@/lib/db/schema";
import { GMAIL_COMPOSE_HREF, MAIL_TO } from "./constants";

export function ContactMono({ copy }: { copy: SiteCopy }) {
  return (
    <section id="contact" className="flex min-h-[100dvh] flex-col justify-center px-4 pt-44 pb-32 sm:px-5">
      <p className="mb-6 text-white/50">Contact</p>
      <p className="max-w-3xl text-[22px] leading-[1.2] tracking-[-0.03em] normal-case sm:text-[34px]">
        {copy.contactHeadline}
      </p>
      <a
        href={GMAIL_COMPOSE_HREF}
        target="_blank"
        rel="noopener noreferrer"
        className="group mt-10 inline-flex w-fit items-center gap-3 border-b border-white/30 pb-2 text-[20px] tracking-[-0.03em] transition hover:border-white sm:text-[44px]"
      >
        {MAIL_TO}
        <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1">
          ↗
        </span>
      </a>
    </section>
  );
}
