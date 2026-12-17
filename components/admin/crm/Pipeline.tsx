import type { StudioState } from "@/lib/crm/metrics";
import { formatWait } from "@/lib/crm/metrics";
import { STATUS_LABELS, type StudioStatus } from "@/lib/studios/templates";
import { InterestBadge, StudioLink, URGENCY_BORDER, URGENCY_DOT } from "./ui";

const COLUMNS: StudioStatus[] = ["pending", "sent", "replied", "client", "no_reply", "rejected", "discarded"];

function caption(s: StudioState) {
  if (s.needsReply) return `Te escribió ${formatWait(s.waitingHours)}`;
  if (s.awaitingThem) return `Le escribiste ${formatWait(s.waitingHours)}`;
  if (s.studio.status === "pending") return `En lista ${formatWait(s.waitingHours)}`;
  return s.studio.location;
}

export function Pipeline({ states }: { states: StudioState[] }) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-4">
      {COLUMNS.map((col) => {
        const items = states
          .filter((s) => (STATUS_LABELS[s.studio.status as StudioStatus] ? s.studio.status : "pending") === col)
          .sort((a, b) => b.waitingHours - a.waitingHours);
        return (
          <div key={col} className="w-64 shrink-0 rounded-2xl bg-black/[0.03] p-3">
            <h3 className="flex items-center justify-between px-1 text-sm font-medium">
              {STATUS_LABELS[col]} <span className="text-muted tabular-nums">{items.length}</span>
            </h3>
            <div className="mt-3 space-y-2">
              {items.map((s) => {
                const colored = col !== "discarded" && col !== "no_reply" && col !== "rejected";
                return (
                  <div
                    key={s.studio.id}
                    className={`rounded-xl border border-border border-l-4 bg-white p-3 text-sm ${
                      colored ? URGENCY_BORDER[s.urgency] : "border-l-black/10"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {colored && <span className={`h-2 w-2 shrink-0 rounded-full ${URGENCY_DOT[s.urgency]}`} />}
                      <StudioLink id={s.studio.id}>{s.studio.name}</StudioLink>
                    </div>
                    <p className="mt-1 text-xs text-muted">{caption(s)}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <span className="rounded-full bg-black/5 px-2 py-0.5 text-[11px]">P{s.studio.priority}</span>
                      <InterestBadge interest={s.studio.interest} />
                    </div>
                  </div>
                );
              })}
              {items.length === 0 && <p className="px-1 text-xs text-muted">Vacío</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
