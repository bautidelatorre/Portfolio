import Link from "next/link";
import type { MissionItem, Missions, Score, Urgency } from "@/lib/crm/metrics";
import { URGENCY_LABELS } from "@/lib/crm/metrics";
import { InterestBadge, StudioLink, URGENCY_BORDER, URGENCY_DOT, URGENCY_TEXT, worst } from "./ui";
import { fmtTime } from "@/lib/crm/time";

function scoreColor(value: number | null) {
  if (value === null) return "#9ca3af";
  if (value >= 80) return "#10b981";
  if (value >= 50) return "#f59e0b";
  return "#dc2626";
}

function ScoreRing({ value }: { value: number | null }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const pct = value ?? 0;
  return (
    <svg viewBox="0 0 120 120" className="h-36 w-36 shrink-0">
      <circle cx="60" cy="60" r={r} fill="none" stroke="#eee" strokeWidth="12" />
      <circle
        cx="60"
        cy="60"
        r={r}
        fill="none"
        stroke={scoreColor(value)}
        strokeWidth="12"
        strokeLinecap="round"
        strokeDasharray={`${(pct / 100) * c} ${c}`}
        transform="rotate(-90 60 60)"
      />
      <text x="60" y="58" textAnchor="middle" fontSize="30" fontWeight="600" fill="currentColor">
        {value === null ? "—" : value}
      </text>
      <text x="60" y="80" textAnchor="middle" fontSize="11" fill="#888">
        score
      </text>
    </svg>
  );
}

function MissionCard({
  title,
  count,
  urgency,
  empty,
  items,
  footer,
  tab,
}: {
  title: string;
  count: React.ReactNode;
  urgency: Urgency | null;
  empty: string;
  items: MissionItem[];
  footer?: React.ReactNode;
  tab?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-border border-l-[6px] bg-white p-5 ${
        urgency ? URGENCY_BORDER[urgency] : "border-l-black/10"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium text-muted">{title}</h3>
          <p className="mt-1 text-4xl font-semibold tabular-nums">{count}</p>
        </div>
        {urgency && items.length > 0 && (
          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${URGENCY_TEXT[urgency]}`}>
            {URGENCY_LABELS[urgency]}
          </span>
        )}
      </div>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.slice(0, 6).map(({ state, detail }) => (
            <li key={state.studio.id} className="flex items-start gap-2 text-sm">
              <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${URGENCY_DOT[state.urgency]}`} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <StudioLink id={state.studio.id}>{state.studio.name}</StudioLink>
                  <InterestBadge interest={state.studio.interest} />
                </div>
                <p className="text-muted">{detail}</p>
              </div>
            </li>
          ))}
          {items.length > 6 && <li className="text-sm text-muted">y {items.length - 6} más…</li>}
        </ul>
      )}
      <div className="mt-4 flex items-center justify-between text-sm">
        {footer}
        {tab && (
          <Link href={`/admin/studios?tab=${tab}`} className="ml-auto text-muted hover:text-foreground">
            Abrir →
          </Link>
        )}
      </div>
    </section>
  );
}

export function Dashboard({ missions, score }: { missions: Missions; score: Score }) {
  const { reply, followUp, send, newReplies, attention, meetingsToday, schedule } = missions;
  const pendingSends = Math.max(send.goal - send.done, 0);
  const todo = reply.length + followUp.length + pendingSends + schedule.length;
  const results = score.results;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.3fr_1fr]">
        <section className="flex flex-col gap-5 rounded-2xl border border-border bg-white p-5 sm:flex-row sm:items-center">
          <ScoreRing value={score.total} />
          <div className="flex-1 space-y-3">
            <p className="text-sm text-muted">
              Resultados de los últimos 30 días (valen el doble) y constancia de los últimos 7
            </p>
            {score.parts.map((p, i) => (
              <div key={p.label}>
                {(i === 0 || score.parts[i - 1]!.group !== p.group) && (
                  <p className="mb-1 text-xs font-semibold tracking-wide text-muted uppercase">{p.group}</p>
                )}
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{p.label}</span>
                  <span className="tabular-nums">{p.value === null ? "—" : `${Math.round(p.value * 100)}%`}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-black/5">
                  <div
                    className="h-2 rounded-full"
                    style={{
                      width: `${Math.round((p.value ?? 0) * 100)}%`,
                      background: scoreColor(p.value === null ? null : p.value * 100),
                    }}
                  />
                </div>
                <p className="mt-0.5 text-xs text-muted">{p.detail}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-2xl border border-border bg-white p-5">
          <p className="text-sm text-muted">Hoy</p>
          <p className="mt-1 text-2xl font-semibold">
            {todo === 0 ? "Todo al día ✓" : `${todo} ${todo === 1 ? "misión pendiente" : "misiones pendientes"}`}
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            {[
              ["Contactados", results.contacted],
              ["Respondieron", results.replied],
              ["Tasa de respuesta", results.responseRate === null ? "—" : `${Math.round(results.responseRate * 100)}%`],
              ["Interesados", results.interested],
              ["Clientes", results.clients],
            ].map(([label, value]) => (
              <div key={label as string} className="rounded-xl bg-black/[0.03] p-3">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="text-xl font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      {(meetingsToday.length > 0 || schedule.length > 0) && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <section className="rounded-2xl border border-border border-l-[6px] border-l-violet-600 bg-white p-5">
            <h3 className="text-sm font-medium text-muted">Reuniones de hoy</h3>
            <p className="mt-1 text-4xl font-semibold tabular-nums">{meetingsToday.length}</p>
            {meetingsToday.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No tenés reuniones hoy.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {meetingsToday.map((m) => (
                  <li key={m.id} className="flex gap-2">
                    <span className="font-semibold tabular-nums">{fmtTime(m.startsAt)} h</span>
                    <span>{m.title}</span>
                    {m.link && (
                      <a href={m.link} target="_blank" rel="noreferrer" className="ml-auto underline">
                        Entrar
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 flex text-sm">
              <Link href="/admin/studios?tab=calendario" className="ml-auto text-muted hover:text-foreground">
                Calendario →
              </Link>
            </div>
          </section>
          <section className="rounded-2xl border border-border border-l-[6px] border-l-red-600 bg-white p-5">
            <h3 className="text-sm font-medium text-muted">Piden reunión: agendala</h3>
            <p className="mt-1 text-4xl font-semibold tabular-nums">{schedule.length}</p>
            {schedule.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Nadie esperando que le agendes.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {schedule.map(({ state, detail }) => (
                  <li key={state.studio.id} className="flex items-start gap-2">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-red-600" />
                    <div className="min-w-0 flex-1">
                      <StudioLink id={state.studio.id}>{state.studio.name}</StudioLink>
                      <p className="text-muted">{detail}</p>
                    </div>
                    <Link
                      href={`/admin/studios?tab=calendario&new=${state.studio.id}`}
                      className="shrink-0 rounded-full bg-violet-600 px-3 py-1 text-xs font-medium text-white hover:opacity-90"
                    >
                      Agendar
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <MissionCard
          title="Responder mails"
          count={reply.length}
          urgency={reply.length ? worst(reply.map((i) => i.state.urgency)) : null}
          empty="No hay estudios esperando tu respuesta."
          items={reply}
          tab="bandeja"
        />
        <MissionCard
          title="Enviar mails nuevos hoy (sugeridos abajo)"
          count={
            <>
              {send.done}
              <span className="text-xl text-muted"> / {send.goal}</span>
            </>
          }
          urgency={send.done >= send.goal ? "ok" : send.urgency}
          empty="No quedan estudios por contactar: agregá más en Estudios."
          items={send.done >= send.goal ? [] : send.suggestions}
          footer={send.done >= send.goal ? <span className="text-emerald-700">Meta del día cumplida ✓</span> : undefined}
          tab="pipeline"
        />
        <MissionCard
          title="Requieren tu atención"
          count={attention.length}
          urgency={attention.length ? worst(attention.map((i) => i.state.urgency)) : null}
          empty="Ningún estudio interesado esperando algo de vos."
          items={attention}
          tab="pipeline"
        />
        <MissionCard
          title="Hacer seguimiento"
          count={followUp.length}
          urgency={followUp.length ? worst(followUp.map((i) => i.state.urgency)) : null}
          empty="Ningún estudio para recontactar hoy."
          items={followUp}
          tab="seguimiento"
        />
        <div className="md:col-span-2">
          <MissionCard
            title="Respondieron esta semana"
            count={newReplies.length}
            urgency={null}
            empty="Todavía no hubo respuestas esta semana."
            items={newReplies}
            tab="bandeja"
          />
        </div>
      </div>

      <p className="flex flex-wrap gap-4 text-xs text-muted">
        {(["ok", "soon", "late", "critical"] as Urgency[]).map((u) => (
          <span key={u} className="flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-full ${URGENCY_DOT[u]}`} /> {URGENCY_LABELS[u]}
          </span>
        ))}
        <span>· el color depende de cuánto hace que la tarea está esperando</span>
      </p>
    </div>
  );
}
