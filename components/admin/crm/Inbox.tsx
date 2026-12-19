import type { StudioMessageRow, StudioRow } from "@/lib/db/schema";
import { Conversations } from "./Conversations";
import { InboxActions } from "./InboxActions";
import { InterestBadge, StudioLink } from "./ui";

export function Inbox({
  messages,
  studios,
  dismissed: dismissedIds = [],
}: {
  messages: StudioMessageRow[];
  studios: StudioRow[];
  dismissed?: string[];
}) {
  const dismissed = new Set(dismissedIds);
  const byId = new Map(studios.map((s) => [s.id, s]));
  const recent = [...messages]
    .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())
    .slice(0, 80);
  if (recent.length === 0) {
    return (
      <p className="text-sm text-muted">
        Todavía no hay mails registrados. Conectá Gmail en Ajustes para ver acá las conversaciones con cada estudio.
      </p>
    );
  }
  return (
    <div className="space-y-6">
    <Conversations messages={messages} studios={studios} dismissed={dismissed} />
    <h3 className="text-sm font-semibold text-muted">Todos los mails</h3>
    <ul className="divide-y divide-border rounded-2xl border border-border bg-white">
      {recent.map((m) => {
        const studio = byId.get(m.studioId);
        const inbound = m.direction === "in";
        return (
          <li key={m.id} className="flex gap-3 p-4 text-sm">
            <span
              className={`mt-0.5 h-6 shrink-0 rounded-full px-2 text-xs leading-6 ${
                inbound ? "bg-emerald-50 text-emerald-700" : "bg-black/5 text-muted"
              }`}
            >
              {inbound ? "Recibido" : "Enviado"}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {studio ? <StudioLink id={studio.id}>{studio.name}</StudioLink> : <span>—</span>}
                {inbound && studio && <InterestBadge interest={studio.interest} />}
                <span className="ml-auto text-xs text-muted">
                  {new Date(m.sentAt).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}
                </span>
              </div>
              <p className="truncate">{m.subject || "(sin asunto)"}</p>
              {m.snippet && <p className="line-clamp-2 text-muted">{m.snippet}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                {inbound && studio && (
                  <InboxActions studioId={studio.id} messageId={m.id} dismissed={dismissed.has(m.id)} />
                )}
                {m.threadId && !m.id.startsWith("web-") && (
                  <a
                    href={`https://mail.google.com/mail/u/0/#all/${m.threadId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="underline"
                  >
                    Abrir en Gmail
                  </a>
                )}
                {inbound && studio && (
                  <a
                    href={`/admin/studios?tab=calendario&new=${studio.id}`}
                    className={
                      studio.interest === "meeting"
                        ? "rounded-full bg-violet-600 px-2.5 py-0.5 font-medium text-white"
                        : "underline"
                    }
                  >
                    Agendar reunión
                  </a>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
    </div>
  );
}
