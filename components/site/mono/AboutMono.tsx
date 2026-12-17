import Image from "next/image";
import type { SiteCopy } from "@/lib/db/schema";
import { FULL_NAME } from "./constants";

export function AboutMono({ copy }: { copy: SiteCopy }) {
  return (
    <section id="about" className="grid gap-10 px-4 pt-28 sm:pt-44 pb-32 sm:px-5 md:grid-cols-[340px_1fr] md:gap-[25px]">
      <div>
        <p className="mb-4 text-white/50">About</p>
        <Image
          src="/foto-bautista.jpg"
          alt={`Photo of ${FULL_NAME}`}
          width={680}
          height={680}
          className="aspect-square w-full max-w-[340px] rounded-[2px] object-cover grayscale transition duration-700 hover:grayscale-0"
        />
      </div>
      <div className="md:pt-9">
        <p className="max-w-4xl text-[22px] leading-[1.2] tracking-[-0.03em] normal-case sm:text-[34px]">
          {copy.aboutHeadline}
        </p>
        <p className="mt-10 max-w-xl leading-relaxed text-white/50 normal-case">{copy.aboutBio}</p>
      </div>
    </section>
  );
}
