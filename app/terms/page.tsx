import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of Service — Bautista de la Torre" };

export default function TermsPage() {
  return (
    <div className="mono-site w-full flex-1">
    <main className="mx-auto max-w-2xl px-5 py-20 text-sm leading-relaxed normal-case">
      <h1 className="text-2xl font-semibold">Terms of Service</h1>
      <p className="mt-2 text-white/50">Last updated: December 17, 2026</p>
      <p className="mt-8">
        This website shows the work of Bautista de la Torre, industrial designer. All images and projects belong to
        their author or to the clients mentioned, and may not be reused without permission.
      </p>
      <p className="mt-4">
        The administration area and “Bata Studio CRM” are private tools for the site owner’s own use and are not
        offered as a service to other people.
      </p>
      <p className="mt-4">
        The site is provided as is. For any question, write to{" "}
        <a className="underline" href="mailto:bautidelatorre@gmail.com">
          bautidelatorre@gmail.com
        </a>
        . See also the <a className="underline" href="/privacy">Privacy Policy</a>.
      </p>
    </main>
    </div>
  );
}
