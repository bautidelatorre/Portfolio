"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { dismissMessage } from "@/lib/actions/studios";
import { studioHref } from "./ui";

// For a mail a studio sent: "Contactar" opens its card with the message box
// (sent from the app, in the same Gmail thread), "Descartar" marks it as not
// needing an answer, so it leaves "Te toca responder" and the counters.
export function InboxActions({
  studioId,
  messageId,
  dismissed = false,
}: {
  studioId: number;
  messageId: string;
  dismissed?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const toggle = () =>
    start(async () => {
      await dismissMessage(messageId, !dismissed);
      router.refresh();
    });
  if (dismissed) {
    return (
      <span className="inline-flex items-center gap-2 text-xs text-muted">
        Descartado
        <button type="button" onClick={toggle} disabled={pending} className="underline disabled:opacity-50">
          Deshacer
        </button>
      </span>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Link
        href={studioHref(studioId)}
        className="rounded-full bg-foreground px-3 py-1 text-xs font-medium text-background hover:opacity-85"
      >
        Contactar
      </Link>
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        className="rounded-full border border-border px-3 py-1 text-xs hover:bg-black/5 disabled:opacity-50"
      >
        {pending ? "…" : "Descartar"}
      </button>
    </span>
  );
}
