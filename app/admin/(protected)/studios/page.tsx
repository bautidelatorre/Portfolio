import Link from "next/link";
import { headers } from "next/headers";
import { getCrmData } from "@/lib/actions/studios";
import { buildMissions, buildScore, buildStates } from "@/lib/crm/metrics";
import { StudiosManager } from "@/components/admin/StudiosManager";
import { Dashboard } from "@/components/admin/crm/Dashboard";
import { Pipeline } from "@/components/admin/crm/Pipeline";
import { Inbox } from "@/components/admin/crm/Inbox";
import { getSeen, markTab } from "@/lib/crm/seen";
import { Settings } from "@/components/admin/crm/Settings";
import { LiveSync } from "@/components/admin/crm/LiveSync";
import { Calendar } from "@/components/admin/crm/Calendar";
import { FollowUp } from "@/components/admin/crm/FollowUp";
import { Clients } from "@/components/admin/crm/Clients";
import { getClients } from "@/lib/actions/clients";

// icon: SVG path (24x24 grid, stroked) for the phone menu.
const TABS = [
  { id: "panel", label: "Panel", hint: "Tu día", icon: "M4 13h6V4H4zM14 20h6v-9h-6zM14 4v3h6V4zM4 20h6v-3H4z" },
  { id: "bandeja", label: "Bandeja", hint: "Quién responde", icon: "M3 13l3-8h12l3 8v6H3zM3 13h5l1 3h6l1-3h5" },
  { id: "seguimiento", label: "Seguimiento", hint: "Recontactar", icon: "M20 12a8 8 0 1 1-3-6.3M20 4v5h-5" },
  { id: "calendario", label: "Calendario", hint: "Reuniones", icon: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5" },
  { id: "estudios", label: "Estudios", hint: "Contactos", icon: "M4 20V8l8-4 8 4v12M9 20v-6h6v6" },
  { id: "potenciales", label: "Clientes potenciales", hint: "Marcas por rubro", icon: "M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" },
  { id: "pipeline", label: "Pipeline", hint: "Etapas", icon: "M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v5h-4z" },
  { id: "clientes", label: "Clientes", hint: "Trabajos", icon: "M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 21c0-4 4-6 8-6s8 2 8 6" },
  { id: "ajustes", label: "Ajustes", hint: "Gmail y metas", icon: "M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6M19 12l2-1-2-4-2 1-2-1.5V4h-4v2.5L9 8 7 7 5 11l2 1v1l-2 1 2 4 2-1 2 1.5V20h4v-2.5l2-1.5 2 1 2-4-2-1z" },
] as const;

export default async function StudiosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const tabParam = typeof params.tab === "string" ? params.tab : "panel";
  const requestedTab = TABS.some((t) => t.id === tabParam) ? tabParam : "panel";
  const openId = typeof params.studio === "string" ? Number(params.studio) : undefined;
  const notice = typeof params.gmail === "string" ? params.gmail : null;
  const newMeetingFor = typeof params.new === "string" ? Number(params.new) : undefined;

  const data = await getCrmData();
  // Links to a studio card point at "Estudios"; a brand's card lives in
  // "Clientes potenciales".
  const openIsBrand = data.studios.find((s) => s.id === openId)?.segment === "brand";
  const tab = requestedTab === "estudios" && openIsBrand ? "potenciales" : requestedTab;
  const clientData = tab === "clientes" ? await getClients() : null;
  const now = data.now;
  const dismissed = new Set(data.dismissed);
  const states = buildStates(data.studios, data.messages, data.goals, now, dismissed);
  const missions = buildMissions(states, data.goals, data.meetings, now);
  const score = buildScore(states, data.messages, data.goals, now, data.meetings);
  // Red counters count only items not seen yet in that tab; opening a tab
  // marks what it shows as seen, so its counter goes away.
  const today = new Date(now).toISOString().slice(0, 10);
  const replyKeys = missions.reply.map((r) => `r${r.state.studio.id}-${r.state.lastIn?.id ?? ""}`);
  const followKeys = missions.followUp.map((f) => `f${f.state.studio.id}-${f.state.followUpAt ?? ""}`);
  const sendLeft = Math.max(missions.send.goal - missions.send.done, 0);
  const tabKeys: Record<string, string[]> = {
    panel: [...replyKeys, ...followKeys, ...(sendLeft > 0 ? [`send-${today}`] : [])],
    bandeja: replyKeys,
    seguimiento: followKeys,
    calendario: [
      ...missions.meetingsToday.map((m) => `m${m.id}`),
      ...missions.schedule.map((s) => `s${s.state.studio.id}-${s.state.lastIn?.id ?? ""}`),
    ],
  };
  if (tabKeys[tab]?.length) await markTab(tab, tabKeys[tab]);
  const seen = await getSeen();
  const badges: Record<string, number> = {};
  for (const [id, keys] of Object.entries(tabKeys)) {
    const unseen = keys.filter((k) => !seen.tabs[id]?.has(k));
    badges[id] = unseen.reduce((n, k) => n + (k === `send-${today}` ? sendLeft : 1), 0);
  }

  // Subject of each studio's latest mail to us, to answer with "Re: ...".
  const replySubjects: Record<number, string> = {};
  for (const m of [...data.messages].sort((a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime())) {
    if (m.direction === "in" && m.subject) replySubjects[m.studioId] = m.subject;
  }

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? "https";
  const callbackUrl = `${proto}://${host}/api/gmail/callback`;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold sm:text-2xl">CRM de estudios</h1>
          <p className="mt-1 text-sm text-muted">
            {new Date(now).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })}
          </p>
        </div>
        <LiveSync connected={!!data.gmail} lastSync={data.lastSync} />
      </div>

      {!data.gmail && tab !== "ajustes" && (
        <Link
          href="/admin/studios?tab=ajustes"
          className="mt-4 block rounded-xl border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-900"
        >
          Gmail todavía no está conectado: las misiones se calculan solo con lo que marques a mano. Conectalo en
          Ajustes →
        </Link>
      )}

      {/* Phones: every section at a glance, as a grid of tiles */}
      <nav className="mt-4 grid grid-cols-4 gap-2 sm:hidden">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/admin/studios?tab=${t.id}`}
            className={`relative flex flex-col items-center gap-1 rounded-xl border px-1 py-2.5 text-center ${
              tab === t.id ? "border-foreground bg-foreground text-background" : "border-border bg-white"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={t.icon} />
            </svg>
            <span className="text-[11px] leading-tight font-medium">{t.label}</span>
            {badges[t.id] ? (
              <span className="absolute -top-1.5 -right-1 rounded-full bg-red-600 px-1.5 text-[10px] leading-4 text-white">{badges[t.id]}</span>
            ) : null}
          </Link>
        ))}
      </nav>
      <p className="mt-3 text-xs text-muted sm:hidden">
        {TABS.find((t) => t.id === tab)?.label} · {TABS.find((t) => t.id === tab)?.hint}
      </p>

      <nav className="mt-5 hidden gap-1 overflow-x-auto border-b border-border text-sm sm:flex">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/admin/studios?tab=${t.id}`}
            className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 whitespace-nowrap ${
              tab === t.id ? "border-foreground font-medium" : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {t.label}
            {badges[t.id] ? (
              <span className="rounded-full bg-red-600 px-1.5 text-[11px] leading-5 text-white">{badges[t.id]}</span>
            ) : null}
          </Link>
        ))}
      </nav>

      <div className="mt-4 sm:mt-6">
        {tab === "panel" && <Dashboard missions={missions} score={score} />}
        {tab === "calendario" && (
          <Calendar
            key={newMeetingFor ?? "none"}
            meetings={data.meetings}
            studios={data.studios}
            prefillStudioId={newMeetingFor}
            now={now}
            meetMode={!data.gmail ? "none" : data.gmail.canMeet ? "ready" : "reconnect"}
          />
        )}
        {tab === "pipeline" && <Pipeline states={states} />}
        {tab === "clientes" && clientData && (
          <Clients clients={clientData.clients} jobs={clientData.jobs} rates={data.rates} now={now} />
        )}
        {tab === "seguimiento" && (
          <FollowUp states={states} now={now} followUpAfterDays={data.goals.followUpAfterDays} />
        )}
        {tab === "bandeja" && <Inbox messages={data.messages} studios={data.studios} dismissed={data.dismissed} />}
        {tab === "potenciales" && (
          <StudiosManager
            mode="brands"
            studios={data.studios.filter((s) => s.segment === "brand")}
            openId={openId}
            sendMode={!data.gmail ? "none" : data.gmail.canSend ? "ready" : "reconnect"}
            rates={data.rates}
            clicks={data.clicks}
            replySubjects={replySubjects}
          />
        )}
        {tab === "estudios" && <StudiosManager
            studios={data.studios.filter((s) => s.segment !== "brand")}
            openId={openId}
            sendMode={!data.gmail ? "none" : data.gmail.canSend ? "ready" : "reconnect"}
            rates={data.rates}
            clicks={data.clicks}
            replySubjects={replySubjects}
          />}
        {tab === "ajustes" && (
          <Settings
            gmail={data.gmail}
            goals={data.goals}
            rates={data.rates}
            hasAi={data.hasAi}
            notice={notice}
            callbackUrl={callbackUrl}
          />
        )}
      </div>
    </div>
  );
}
