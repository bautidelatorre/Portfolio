import Link from "next/link";
import { headers } from "next/headers";
import { getCrmData } from "@/lib/actions/studios";
import { buildMissions, buildScore, buildStates } from "@/lib/crm/metrics";
import { StudiosManager } from "@/components/admin/StudiosManager";
import { Dashboard } from "@/components/admin/crm/Dashboard";
import { Pipeline } from "@/components/admin/crm/Pipeline";
import { Inbox } from "@/components/admin/crm/Inbox";
import { Settings } from "@/components/admin/crm/Settings";
import { LiveSync } from "@/components/admin/crm/LiveSync";
import { Calendar } from "@/components/admin/crm/Calendar";
import { FollowUp } from "@/components/admin/crm/FollowUp";
import { Clients } from "@/components/admin/crm/Clients";
import { getClients } from "@/lib/actions/clients";

const TABS = [
  { id: "panel", label: "Panel" },
  { id: "pipeline", label: "Pipeline" },
  { id: "bandeja", label: "Bandeja" },
  { id: "seguimiento", label: "Seguimiento" },
  { id: "calendario", label: "Calendario" },
  { id: "clientes", label: "Clientes" },
  { id: "estudios", label: "Estudios" },
  { id: "ajustes", label: "Ajustes" },
] as const;

export default async function StudiosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const tabParam = typeof params.tab === "string" ? params.tab : "panel";
  const tab = TABS.some((t) => t.id === tabParam) ? tabParam : "panel";
  const openId = typeof params.studio === "string" ? Number(params.studio) : undefined;
  const notice = typeof params.gmail === "string" ? params.gmail : null;
  const newMeetingFor = typeof params.new === "string" ? Number(params.new) : undefined;

  const data = await getCrmData();
  const clientData = tab === "clientes" ? await getClients() : null;
  const now = data.now;
  const states = buildStates(data.studios, data.messages, data.goals, now);
  const missions = buildMissions(states, data.goals, data.meetings, now);
  const score = buildScore(states, data.messages, data.goals, now, data.meetings);
  const badges: Record<string, number> = {
    panel: missions.reply.length + missions.followUp.length + Math.max(missions.send.goal - missions.send.done, 0),
    bandeja: missions.reply.length,
    seguimiento: missions.followUp.length,
    calendario: missions.meetingsToday.length + missions.schedule.length,
  };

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
          <h1 className="text-2xl font-semibold">CRM de estudios</h1>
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

      <nav className="mt-5 flex gap-1 overflow-x-auto border-b border-border text-sm">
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

      <div className="mt-6">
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
        {tab === "bandeja" && <Inbox messages={data.messages} studios={data.studios} />}
        {tab === "estudios" && <StudiosManager
            studios={data.studios}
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
