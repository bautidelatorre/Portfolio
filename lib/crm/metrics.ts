// Pure CRM calculations: missions of the day, urgency colors and score.
import type { MeetingRow, StudioMessageRow, StudioRow } from "@/lib/db/schema";
import { dayKey } from "./time";
import type { CrmGoals } from "./kv";

export type Urgency = "ok" | "soon" | "late" | "critical";

export const URGENCY_LABELS: Record<Urgency, string> = {
  ok: "A tiempo",
  soon: "Pronto",
  late: "Atrasado",
  critical: "Urgente",
};

export type StudioState = {
  studio: StudioRow;
  lastIn: StudioMessageRow | null;
  lastOut: StudioMessageRow | null;
  firstOut: StudioMessageRow | null;
  outsSinceReply: number;
  needsReply: boolean;
  awaitingThem: boolean;
  waitingHours: number; // how long the current task has been waiting
  followUpAt: number | null; // when to recontact (no answer yet)
  followUpDue: boolean;
  urgency: Urgency;
};

export type MissionItem = { state: StudioState; detail: string };

export type Missions = {
  meetingsToday: MeetingRow[];
  schedule: MissionItem[];
  reply: MissionItem[];
  followUp: MissionItem[];
  send: { done: number; goal: number; urgency: Urgency; suggestions: MissionItem[] };
  newReplies: MissionItem[];
  attention: MissionItem[];
};

export type Score = {
  total: number | null;
  parts: { label: string; value: number | null; detail: string; weight: number; group: "Resultados" | "Constancia" }[];
  results: { contacted: number; replied: number; responseRate: number | null; interested: number; clients: number };
};

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const CLOSED = new Set(["discarded", "rejected", "client"]);

function level(value: number, steps: [number, number, number]): Urgency {
  if (value < steps[0]) return "ok";
  if (value < steps[1]) return "soon";
  if (value < steps[2]) return "late";
  return "critical";
}

export function formatWait(hours: number) {
  if (hours < 1) return "hace menos de 1 h";
  if (hours < 48) return `hace ${Math.round(hours)} h`;
  return `hace ${Math.round(hours / 24)} días`;
}

export function buildStates(
  studios: StudioRow[],
  messages: StudioMessageRow[],
  goals: CrmGoals,
  now = Date.now(),
  // Inbound mails dismissed from the Bandeja: they don't need an answer.
  dismissed: Set<string> = new Set()
): StudioState[] {
  const byStudio = new Map<number, StudioMessageRow[]>();
  for (const m of messages) {
    const list = byStudio.get(m.studioId) ?? [];
    list.push(m);
    byStudio.set(m.studioId, list);
  }
  return studios.map((studio) => {
    const list = (byStudio.get(studio.id) ?? []).sort(
      (a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime()
    );
    const lastIn = list.find((m) => m.direction === "in") ?? null;
    const lastOut = list.find((m) => m.direction === "out") ?? null;
    const outs = list.filter((m) => m.direction === "out");
    const firstOut = outs[outs.length - 1] ?? null;
    const t = (m: StudioMessageRow | null) => (m ? new Date(m.sentAt).getTime() : 0);
    const outsSinceReply = outs.filter((m) => t(m) > t(lastIn)).length;
    const closed = studio.status === "discarded";
    const needsReply = !closed && !!lastIn && t(lastIn) > t(lastOut) && !dismissed.has(lastIn.id);
    const awaitingThem =
      !CLOSED.has(studio.status) && studio.status !== "no_reply" && !!lastOut && t(lastOut) > t(lastIn);

    // Follow-up: by default followUpAfterDays after our last mail; a date set by
    // hand from the Seguimiento tab wins while it is newer than that mail.
    let followUpAt: number | null = null;
    if (awaitingThem) {
      const manual = studio.nextFollowUp ? new Date(studio.nextFollowUp).getTime() : 0;
      followUpAt = manual > t(lastOut) ? manual : t(lastOut) + goals.followUpAfterDays * DAY;
    }
    const followUpDue = followUpAt !== null && now >= followUpAt;

    let waitingHours = 0;
    let urgency: Urgency = "ok";
    if (needsReply) {
      waitingHours = (now - t(lastIn)) / HOUR;
      const r = goals.replyWithinHours;
      urgency = level(waitingHours, [r / 2, r, r * 2]);
    } else if (awaitingThem) {
      waitingHours = (now - t(lastOut)) / HOUR;
      const overdue = (now - followUpAt!) / HOUR;
      urgency = overdue < 0 ? "ok" : level(overdue, [24, 72, 168]);
    } else if (studio.status === "pending" && !lastOut) {
      waitingHours = (now - new Date(studio.createdAt).getTime()) / HOUR;
      urgency = level(waitingHours, [72, 168, 336]);
    }
    return {
      studio, lastIn, lastOut, firstOut, outsSinceReply, needsReply, awaitingThem, waitingHours, followUpAt, followUpDue, urgency,
    };
  });
}

export const INTEREST_RANK: Record<string, number> = { meeting: 4, high: 3, medium: 2, low: 1, none: 0, "": 1 };

const byInterest = (a: StudioState, b: StudioState) =>
  (INTEREST_RANK[b.studio.interest] ?? 1) - (INTEREST_RANK[a.studio.interest] ?? 1);

export function buildMissions(
  states: StudioState[],
  goals: CrmGoals,
  meetings: MeetingRow[],
  now = Date.now()
): Missions {
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);

  const today = dayKey(now);
  const meetingsToday = meetings
    .filter((m) => dayKey(m.startsAt) === today)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

  const upcoming = new Set(
    meetings.filter((m) => new Date(m.startsAt).getTime() > now - 2 * HOUR).map((m) => m.studioId)
  );
  const schedule = states
    .filter((s) => s.studio.interest === "meeting" && !upcoming.has(s.studio.id) && !CLOSED.has(s.studio.status))
    .sort((a, b) => b.waitingHours - a.waitingHours)
    .map((state) => ({
      state,
      detail: state.studio.interestSummary || "Pidió una reunión",
    }));

  // Most interested first, then the longest waiting.
  const reply = states
    .filter((s) => s.needsReply)
    .sort((a, b) => byInterest(a, b) || b.waitingHours - a.waitingHours)
    .map((state) => ({ state, detail: `Te escribió ${formatWait(state.waitingHours)}` }));

  const followUp = states
    .filter((s) => s.followUpDue)
    .sort((a, b) => a.followUpAt! - b.followUpAt! || byInterest(a, b))
    .map((state) => ({
      state,
      detail:
        state.outsSinceReply >= 3
          ? `Sin respuesta tras ${state.outsSinceReply} mails: ¿pasarlo a "Sin respuesta"?`
          : `Último mail ${formatWait(state.waitingHours)}, sin respuesta`,
    }));

  const done = states.filter(
    (s) => s.firstOut && new Date(s.firstOut.sentAt).getTime() >= startOfDay.getTime()
  ).length;
  const goal = goals.dailyNewEmails;
  const hourOfDay = (now - startOfDay.getTime()) / HOUR;
  const ratio = goal > 0 ? done / goal : 1;
  const sendUrgency: Urgency =
    ratio >= 1 ? "ok" : hourOfDay < 12 ? "soon" : hourOfDay < 18 ? "late" : "critical";
  const suggestions = states
    // Brands (Clientes potenciales) are written to on a date Bauti picks.
    .filter((s) => s.studio.status === "pending" && !s.lastOut && s.studio.segment !== "brand")
    .sort((a, b) => a.studio.priority - b.studio.priority || b.waitingHours - a.waitingHours)
    .slice(0, Math.max(goal - done, 0) + 2)
    .map((state) => ({ state, detail: `Prioridad ${state.studio.priority} · en lista ${formatWait(state.waitingHours)}` }));

  const newReplies = states
    .filter((s) => s.lastIn && now - new Date(s.lastIn.sentAt).getTime() < 7 * DAY)
    .sort(
      (a, b) =>
        byInterest(a, b) ||
        new Date(b.lastIn!.sentAt).getTime() - new Date(a.lastIn!.sentAt).getTime()
    )
    .map((state) => ({
      state,
      detail: state.studio.interestSummary || state.lastIn!.snippet.slice(0, 140),
    }));

  const attention = states
    .filter(
      (s) =>
        !CLOSED.has(s.studio.status) &&
        ["meeting", "high", "medium"].includes(s.studio.interest) &&
        (s.needsReply || s.awaitingThem)
    )
    .sort((a, b) => byInterest(a, b) || b.waitingHours - a.waitingHours)
    .map((state) => ({
      state,
      detail: state.needsReply
        ? `Interesado y esperando tu respuesta (${formatWait(state.waitingHours)})`
        : `Interesado: seguí la conversación`,
    }));

  return {
    meetingsToday,
    schedule,
    reply,
    followUp,
    send: { done, goal, urgency: sendUrgency, suggestions },
    newReplies,
    attention,
  };
}

// How well tasks are being completed over the last 7 days, from 0 to 100.
export function buildScore(
  states: StudioState[],
  messages: StudioMessageRow[],
  goals: CrmGoals,
  now = Date.now(),
  meetings: { studioId: number | null; startsAt: Date | string }[] = []
): Score {
  const weekAgo = now - 7 * DAY;
  const replyWindow = goals.replyWithinHours * HOUR;

  // 1. Replies on time: their messages from the last 7 days answered within the goal.
  const sorted = [...messages].sort((a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime());
  let onTime = 0;
  let due = 0;
  for (const m of sorted) {
    const t = new Date(m.sentAt).getTime();
    if (m.direction !== "in" || t < weekAgo) continue;
    const answer = sorted.find(
      (o) => o.studioId === m.studioId && o.direction === "out" && new Date(o.sentAt).getTime() > t
    );
    const answeredAt = answer ? new Date(answer.sentAt).getTime() : null;
    if (answeredAt !== null && answeredAt - t <= replyWindow) {
      onTime++;
      due++;
    } else if ((answeredAt ?? now) - t > replyWindow) {
      due++;
    }
  }

  // 2. New emails sent vs. the daily goal (over the days the CRM has existed, max 7).
  const firstStudio = Math.min(...states.map((s) => new Date(s.studio.createdAt).getTime()), now);
  const days = Math.min(7, Math.max(1, Math.ceil((now - Math.max(firstStudio, weekAgo)) / DAY)));
  const sentWeek = states.filter((s) => s.firstOut && new Date(s.firstOut.sentAt).getTime() >= weekAgo).length;
  const sendTarget = goals.dailyNewEmails * days;

  // 3. Follow-ups: conversations waiting on them that are not overdue.
  const waiting = states.filter((s) => s.awaitingThem);
  const overdue = waiting.filter((s) => s.followUpAt !== null && now - s.followUpAt > 2 * DAY).length;

  // Results (last 30 days) weigh more than activity: what matters is getting
  // answers, meetings and clients, not only sending mails.
  const monthAgo = now - 30 * DAY;
  const contactedMonth = states.filter((s) => s.lastOut && new Date(s.lastOut.sentAt).getTime() >= monthAgo);
  const answeredMonth = states.filter((s) => s.lastIn && new Date(s.lastIn.sentAt).getTime() >= monthAgo).length;
  const meetingStudios = new Set(
    meetings.filter((m) => m.studioId && new Date(m.startsAt).getTime() >= monthAgo).map((m) => m.studioId)
  );
  const hot = states.filter(
    (s) => ["meeting", "high"].includes(s.studio.interest) || meetingStudios.has(s.studio.id)
  ).length;
  const clientsWon = states.filter((s) => s.studio.status === "client").length;

  const parts: Score["parts"] = [
    {
      label: "Respuestas conseguidas",
      group: "Resultados",
      weight: 2,
      value: contactedMonth.length > 0 ? Math.min(1, answeredMonth / contactedMonth.length / 0.2) : null,
      detail:
        contactedMonth.length > 0
          ? `${answeredMonth} respuestas de ${contactedMonth.length} estudios contactados en 30 días (meta: 20%)`
          : "Todavía no hay contactos este mes",
    },
    {
      label: "Interesados y reuniones",
      group: "Resultados",
      weight: 2,
      value: contactedMonth.length > 0 || hot > 0 ? Math.min(1, hot / 2) : null,
      detail: `${hot} con interés alto o reunión (meta: 2 por mes)`,
    },
    {
      label: "Clientes nuevos",
      group: "Resultados",
      weight: 2,
      value: Math.min(1, clientsWon / 2),
      detail: `${clientsWon} de 2 (tu objetivo: sumar 2 estudios como Dani)`,
    },
    {
      label: "Respuestas a tiempo",
      group: "Constancia",
      weight: 1,
      value: due > 0 ? onTime / due : null,
      detail: due > 0 ? `${onTime} de ${due} contestados en menos de ${goals.replyWithinHours} h` : "Sin respuestas que contestar esta semana",
    },
    {
      label: "Mails nuevos enviados",
      group: "Constancia",
      weight: 1,
      value: sendTarget > 0 ? Math.min(1, sentWeek / sendTarget) : null,
      detail: `${sentWeek} de ${sendTarget} (meta: ${goals.dailyNewEmails} por día)`,
    },
    {
      label: "Seguimientos al día",
      group: "Constancia",
      weight: 1,
      value: waiting.length > 0 ? 1 - overdue / waiting.length : null,
      detail: waiting.length > 0 ? `${overdue} de ${waiting.length} esperando seguimiento` : "No hay conversaciones esperando",
    },
  ];
  const scored = parts.filter((p) => p.value !== null);
  const weight = scored.reduce((a, p) => a + p.weight, 0);
  const total = weight ? Math.round((scored.reduce((a, p) => a + p.value! * p.weight, 0) / weight) * 100) : null;

  const contacted = states.filter((s) => s.lastOut).length;
  const replied = states.filter((s) => s.lastIn).length;
  return {
    total,
    parts,
    results: {
      contacted,
      replied,
      responseRate: contacted > 0 ? replied / contacted : null,
      interested: states.filter((s) => ["meeting", "high", "medium"].includes(s.studio.interest)).length,
      clients: states.filter((s) => s.studio.status === "client").length,
    },
  };
}
