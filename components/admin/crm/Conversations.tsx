import type { StudioMessageRow, StudioRow } from "@/lib/db/schema";
import { InboxActions } from "./InboxActions";
import { InterestBadge, StudioLink } from "./ui";

// Who has to answer next in each conversation, from the last email (synced
// from Gmail): if the studio wrote last it's Bauti's turn, otherwise he waits.
type Conv = { studio: StudioRow; last: StudioMessageRow | null; at: Date };

const CLOSED = new Set(["rejected", "discarded"]);

function daysAgo(d: Date) {
  const days = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  return days <= 0 ? "hoy" : days === 1 ? "hace 1 día" : `hace ${days} días`;
}

export function splitConversations(
  messages: StudioMessageRow[],
  studios: StudioRow[],
  dismissed: Set<string> = new Set()
) {
  const lastBy = new Map<number, StudioMessageRow>();
  for (const m of messages) {
    const prev = lastBy.get(m.studioId);
    if (!prev || new Date(m.sentAt) > new Date(prev.sentAt)) lastBy.set(m.studioId, m);
  }
  const yourTurn: Conv[] = [];
  const waiting: Conv[] = [];
  for (const s of studios) {
    if (CLOSED.has(s.status)) continue;
    const last = lastBy.get(s.id) ?? null;
    if (last) {
      const c = { studio: s, last, at: new Date(last.sentAt) };
      if (last.direction === "in") {
        if (!dismissed.has(last.id)) yourTurn.push(c);
      } else waiting.push(c);
    } else if (s.status === "replied" && s.lastContactAt && !dismissed.has(`none-${s.id}`)) {
      // Answered before the CRM and not synced yet: treat as his turn.
      yourTurn.push({ studio: s, last: null, at: new Date(s.lastContactAt) });
    } else if (s.status === "sent" && s.lastContactAt) {
      // Mailed before Gmail was connected: no thread, but he's waiting.
      waiting.push({ studio: s, last: null, at: new Date(s.lastContactAt) });
    }
  }
  const oldestFirst = (a: Conv, b: Conv) => a.at.getTime() - b.at.getTime();
  return { yourTurn: yourTurn.sort(oldestFirst), waiting: waiting.sort(oldestFirst) };
}

function Row({ c, mine }: { c: Conv; mine: boolean }) {
  return (
    <li className="p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <StudioLink id={c.studio.id}>{c.studio.name}</StudioLink>
        {mine && <InterestBadge interest={c.studio.interest} />}
        <span className={`ml-auto text-xs ${mine ? "font-medium text-amber-700" : "text-muted"}`}>
          {mine ? "te escribió " : "le escribiste "}
          {daysAgo(c.at)}
        </span>
      </div>
      {c.last ? (
        <>
          <p className="truncate">{c.last.subject || "(sin asunto)"}</p>
          {c.last.snippet && <p className="line-clamp-1 text-muted">{c.last.snippet}</p>}
        </>
      ) : (
        <p className="text-muted">{mine ? "Respondió antes del CRM (sin sincronizar)" : "Mail enviado antes de conectar Gmail"}</p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {mine && <InboxActions studioId={c.studio.id} messageId={c.last?.id ?? `none-${c.studio.id}`} />}
        {c.last?.threadId && !c.last.id.startsWith("web-") && (
          <a
            href={`https://mail.google.com/mail/u/0/#all/${c.last.threadId}`}
            target="_blank"
            rel="noreferrer"
            className="text-xs underline"
          >
            Abrir en Gmail
          </a>
        )}
      </div>
    </li>
  );
}

function Column({ title, hint, items, mine }: { title: string; hint: string; items: Conv[]; mine: boolean }) {
  return (
    <section className={`rounded-2xl border bg-white ${mine ? "border-amber-300" : "border-border"}`}>
      <header className="flex items-baseline gap-2 border-b border-border px-3 py-2">
        <h3 className="font-semibold">{title}</h3>
        <span className={`rounded-full px-2 text-xs leading-5 ${mine ? "bg-amber-100 text-amber-800" : "bg-black/5 text-muted"}`}>
          {items.length}
        </span>
        <span className="ml-auto text-xs text-muted">{hint}</span>
      </header>
      {items.length === 0 ? (
        <p className="p-3 text-sm text-muted">{mine ? "Nada pendiente. Estás al día." : "No estás esperando a nadie."}</p>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((c) => (
            <Row key={c.studio.id} c={c} mine={mine} />
          ))}
        </ul>
      )}
    </section>
  );
}

export function Conversations({
  messages,
  studios,
  dismissed,
}: {
  messages: StudioMessageRow[];
  studios: StudioRow[];
  dismissed: Set<string>;
}) {
  const { yourTurn, waiting } = splitConversations(messages, studios, dismissed);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Column title="Te toca responder" hint="El estudio escribió último" items={yourTurn} mine />
      <Column title="Esperando su respuesta" hint="Vos escribiste último" items={waiting} mine={false} />
    </div>
  );
}
