import Link from "next/link";
import type { Urgency } from "@/lib/crm/metrics";
import { INTEREST_LABELS } from "@/lib/studios/templates";

export const URGENCY_DOT: Record<Urgency, string> = {
  ok: "bg-emerald-500",
  soon: "bg-yellow-400",
  late: "bg-orange-500",
  critical: "bg-red-600 animate-pulse",
};

export const URGENCY_BORDER: Record<Urgency, string> = {
  ok: "border-l-emerald-500",
  soon: "border-l-yellow-400",
  late: "border-l-orange-500",
  critical: "border-l-red-600",
};

export const URGENCY_TEXT: Record<Urgency, string> = {
  ok: "text-emerald-700 bg-emerald-50",
  soon: "text-yellow-800 bg-yellow-50",
  late: "text-orange-700 bg-orange-50",
  critical: "text-red-700 bg-red-50",
};

const RANK: Record<Urgency, number> = { ok: 0, soon: 1, late: 2, critical: 3 };

export function worst(levels: Urgency[]): Urgency {
  return levels.reduce<Urgency>((w, u) => (RANK[u] > RANK[w] ? u : w), "ok");
}

const INTEREST_STYLE: Record<string, string> = {
  meeting: "bg-violet-600 text-white",
  high: "bg-emerald-600 text-white",
  medium: "bg-sky-100 text-sky-800",
  low: "bg-black/5 text-muted",
  none: "bg-black/5 text-muted line-through",
};

export function InterestBadge({ interest }: { interest: string }) {
  if (!interest || !INTEREST_LABELS[interest]) return null;
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] ${INTEREST_STYLE[interest]}`}>
      {INTEREST_LABELS[interest]}
    </span>
  );
}

export function studioHref(id: number) {
  return `/admin/studios?tab=estudios&studio=${id}#studio-${id}`;
}

export function StudioLink({ id, children }: { id: number; children: React.ReactNode }) {
  return (
    <Link href={studioHref(id)} className="font-medium hover:underline">
      {children}
    </Link>
  );
}
