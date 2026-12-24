"use server";

import { asc, eq, gte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import {
  meetings,
  linkClicks,
  type LinkClickRow,
  studioMessages,
  studios,
  type MeetingRow,
  type StudioMessageRow,
  type StudioRow,
} from "@/lib/db/schema";
import { auth } from "@/lib/auth";
import { STUDIO_SEED } from "@/lib/studios/seed";
import { ensureCrmTables as ensureTable } from "@/lib/crm/setup";
import { getGoals, kvGet, kvSet, type CrmGoals } from "@/lib/crm/kv";
import { canMeet, canSend, disconnectGmail, getGmailConnection, gmailSend } from "@/lib/crm/gmail";
import { isEmail } from "@/lib/studios/templates";
import { FOUND_EMAILS } from "@/lib/studios/contact-emails";
import { REPLIED_STUDIOS } from "@/lib/studios/replied-studios";
import { POTENTIAL_BRANDS, REMOVED_BRANDS } from "@/lib/studios/potential-brands";
import { syncGmail, type SyncResult } from "@/lib/crm/sync";
import { trackLinks } from "@/lib/crm/tracking";
import { bellKey, getDismissed, getSeen, markBell, setDismissed } from "@/lib/crm/seen";
import { DEFAULT_RATES, withRanges, type Rates } from "@/lib/crm/rates";
import { createMeetEvent, deleteMeetEvent, googleMeetings, type CalendarMeeting } from "@/lib/crm/calendar";

async function requireAdmin() {
  const session = await auth();
  if (!session) throw new Error("Not authorized");
}

export type StudioInput = {
  name: string;
  location: string;
  language: string;
  priority: number;
  services: string;
  whatTheyDo: string;
  offerNote: string;
  contact: string;
  status: string;
  notes: string;
};

function clean(input: StudioInput) {
  return {
    name: input.name.trim(),
    location: input.location.trim(),
    language: input.language === "es" ? "es" : "en",
    priority: Math.min(3, Math.max(1, Math.round(Number(input.priority) || 2))),
    services: input.services.trim(),
    whatTheyDo: input.whatTheyDo.trim(),
    offerNote: input.offerNote.trim(),
    contact: input.contact.trim(),
    status: input.status || "pending",
    notes: input.notes.trim(),
  };
}

type Result = { error?: string };

async function run(fn: () => Promise<unknown>): Promise<Result> {
  try {
    await requireAdmin();
    await ensureTable();
    await fn();
    revalidatePath("/admin/studios");
    return {};
  } catch (err) {
    return { error: (err as Error).message };
  }
}

export async function getStudios(): Promise<StudioRow[]> {
  await requireAdmin();
  await ensureTable();
  return db.select().from(studios).orderBy(asc(studios.priority), asc(studios.name));
}

export async function createStudio(input: StudioInput): Promise<Result> {
  const values = clean(input);
  if (!values.name) return { error: "Falta el nombre del estudio." };
  return run(async () => {
    // Avoid loading the same studio twice (and writing to it twice).
    const existing = await db.select().from(studios);
    const contact = values.contact.trim().toLowerCase();
    const twin = existing.find(
      (s) =>
        s.name.trim().toLowerCase() === values.name.trim().toLowerCase() ||
        (!!contact && s.contact.trim().toLowerCase() === contact)
    );
    if (twin) throw new Error(`Ese estudio ya está cargado como "${twin.name}".`);
    await db.insert(studios).values(values);
  });
}

export async function updateStudio(id: number, input: StudioInput): Promise<Result> {
  const values = clean(input);
  if (!values.name) return { error: "Falta el nombre del estudio." };
  return run(() =>
    db.update(studios).set({ ...values, updatedAt: new Date() }).where(eq(studios.id, id))
  );
}

export async function setStudioStatus(id: number, status: string): Promise<Result> {
  return run(async () => {
    await db
      .update(studios)
      .set({
        status,
        updatedAt: new Date(),
        ...(status === "sent" ? { lastContactAt: new Date() } : {}),
      })
      .where(eq(studios.id, id));
    // Contact forms don't go through Gmail: log the send by hand.
    if (status === "sent") await logManualSend(id);
  });
}

async function logManualSend(studioId: number) {
  const now = new Date();
  await db
    .insert(studioMessages)
    .values({
      id: `manual-${studioId}-${now.getTime()}`,
      studioId,
      direction: "out",
      sentAt: now,
      subject: "Marcado como enviado a mano",
      snippet: "",
    })
    .onConflictDoNothing();
}

export async function setStudioInterest(id: number, interest: string): Promise<Result> {
  return run(() =>
    db.update(studios).set({ interest, updatedAt: new Date() }).where(eq(studios.id, id))
  );
}

export type CrmData = {
  studios: StudioRow[];
  messages: StudioMessageRow[];
  meetings: CalendarMeeting[];
  clicks: LinkClickRow[];
  rates: Rates;
  goals: CrmGoals;
  gmail: { email: string; connectedAt: string; canSend: boolean; canMeet: boolean } | null;
  lastSync: string | null;
  hasAi: boolean;
  now: number;
  dismissed: string[];
};

export async function getCrmData(): Promise<CrmData> {
  await requireAdmin();
  await ensureTable();
  await fillFoundEmails();
  await addRepliedStudios();
  await addPotentialBrands();
  const [studioRows, messages, meetingRows, goals, connection, lastSync, clicks, rates] = await Promise.all([
    db.select().from(studios).orderBy(asc(studios.priority), asc(studios.name)),
    db.select().from(studioMessages),
    db.select().from(meetings).orderBy(asc(meetings.startsAt)),
    getGoals(),
    getGmailConnection(),
    kvGet<string>("gmail_last_sync"),
    db.select().from(linkClicks),
    getRates(),
  ]);
  const dismissed = [...(await getDismissed())];
  const now = Date.now();
  const external = await googleMeetings(
    studioRows,
    new Set(meetingRows.map((m) => m.googleEventId).filter(Boolean)),
    new Date(now - 45 * 86_400_000),
    new Date(now + 120 * 86_400_000)
  );
  const allMeetings: CalendarMeeting[] = [...meetingRows, ...external].sort(
    (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()
  );
  return {
    studios: studioRows,
    messages,
    meetings: allMeetings,
    clicks: clicks.filter((c) => !c.suspect),
    rates,
    goals,
    gmail: connection
      ? { email: connection.email, connectedAt: connection.connectedAt, canSend: canSend(connection), canMeet: canMeet(connection) }
      : null,
    lastSync,
    hasAi: !!process.env.ANTHROPIC_API_KEY,
    now,
    dismissed,
  };
}

export async function syncNow(force = false): Promise<SyncResult> {
  try {
    await requireAdmin();
    const result = await syncGmail({ force });
    if (!result.skipped) revalidatePath("/admin/studios");
    return result;
  } catch (err) {
    return { connected: true, error: (err as Error).message };
  }
}

export async function saveGoals(goals: CrmGoals): Promise<Result> {
  return run(() =>
    kvSet("crm_goals", {
      dailyNewEmails: Math.max(0, Math.round(goals.dailyNewEmails)),
      replyWithinHours: Math.max(1, Math.round(goals.replyWithinHours)),
      followUpAfterDays: Math.max(1, Math.round(goals.followUpAfterDays)),
      v: 2,
    })
  );
}

export async function disconnectGmailAction(): Promise<Result> {
  return run(() => disconnectGmail());
}

export async function deleteStudio(id: number): Promise<Result> {
  return run(async () => {
    await deleteStudioRows(id);
  });
}

export async function seedStudios(): Promise<Result> {
  return run(async () => {
    const existing = await db.select({ name: studios.name }).from(studios);
    const names = new Set(existing.map((s) => s.name.toLowerCase()));
    const missing = STUDIO_SEED.filter((s) => !names.has(s.name.toLowerCase()));
    if (missing.length > 0) await db.insert(studios).values(missing);
  });
}

const ALREADY_SENT = "Ya le mandaste un mail a este estudio";

export async function sendStudioEmail(
  id: number,
  subject: string,
  body: string,
  allowRepeat = false,
  reply = false // an answer to their mail: goes in the same Gmail thread
): Promise<Result> {
  if (reply) allowRepeat = true;
  return run(async () => {
    const [studio] = await db.select().from(studios).where(eq(studios.id, id));
    if (!studio) throw new Error("No encontré el estudio.");
    const to = studio.contact.trim();
    if (!isEmail(to)) throw new Error("Este estudio no tiene un mail cargado en Contacto.");
    if (!allowRepeat) {
      // Never write twice to the same studio (or address) by mistake.
      const previous = (await db.select().from(studioMessages))
        .filter(
          (m) =>
            m.direction === "out" &&
            (m.studioId === id || m.counterpart.toLowerCase() === to.toLowerCase())
        )
        .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())[0];
      if (previous) {
        const when = new Date(previous.sentAt).toLocaleDateString("es-AR", {
          day: "numeric",
          month: "long",
          timeZone: "America/Argentina/Cordoba",
        });
        throw new Error(`${ALREADY_SENT} el ${when}.`);
      }
    }
    if (!subject.trim() || !body.trim()) throw new Error("Falta el asunto o el mensaje.");
    const connection = await getGmailConnection();
    if (!connection) throw new Error("Primero conectá Gmail en Ajustes.");
    let threadId: string | undefined;
    if (reply) {
      const last = (await db.select().from(studioMessages).where(eq(studioMessages.studioId, id)))
        .filter((m) => m.direction === "in" && m.threadId)
        .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())[0];
      threadId = last?.threadId || undefined;
    }
    const trackedBody = await trackLinks(id, body);
    const sent = await gmailSend(connection, to, subject.trim(), trackedBody, threadId);
    const now = new Date();
    await db
      .insert(studioMessages)
      .values({
        id: sent.id,
        studioId: id,
        direction: "out",
        sentAt: now,
        subject: subject.trim().slice(0, 300),
        snippet: body.slice(0, 200),
        threadId: sent.threadId,
        counterpart: to.toLowerCase(),
      })
      .onConflictDoNothing();
    await db
      .update(studios)
      .set({
        status: ["pending", "no_reply"].includes(studio.status) ? "sent" : studio.status,
        lastContactAt: now,
        updatedAt: now,
      })
      .where(eq(studios.id, id));
  });
}

export type MeetingInput = {
  studioId: number | null;
  title: string;
  startsAt: string; // ISO
  durationMin: number;
  link: string;
  notes: string;
  autoMeet?: boolean; // create a Google Calendar event with a Meet link
  invite?: boolean; // also send the invitation to the studio's email
};

export async function createMeeting(input: MeetingInput): Promise<Result> {
  const startsAt = new Date(input.startsAt);
  if (!input.title.trim() || Number.isNaN(startsAt.getTime())) {
    return { error: "Falta el título o la fecha de la reunión." };
  }
  return run(async () => {
    const durationMin = Math.max(5, Math.round(input.durationMin) || 30);
    let link = input.link.trim();
    let googleEventId = "";
    if (input.autoMeet) {
      let attendee: string | undefined;
      if (input.invite && input.studioId) {
        const [studio] = await db.select().from(studios).where(eq(studios.id, input.studioId));
        const contact = studio?.contact.trim() ?? "";
        if (!isEmail(contact)) throw new Error("El estudio no tiene un mail cargado para invitarlo.");
        attendee = contact;
      }
      const event = await createMeetEvent({
        title: input.title.trim(),
        startsAt,
        durationMin,
        notes: [input.notes.trim(), link].filter(Boolean).join("\n\n"),
        attendee,
      });
      googleEventId = event.id;
      if (event.link) link = event.link;
    }
    await db.insert(meetings).values({
      studioId: input.studioId,
      title: input.title.trim(),
      startsAt,
      durationMin,
      link,
      notes: input.notes.trim(),
      googleEventId,
    });
    if (input.studioId) {
      // The proposal has been handled.
      await db
        .update(studios)
        .set({ proposedMeeting: "", updatedAt: new Date() })
        .where(eq(studios.id, input.studioId));
    }
  });
}

export async function deleteMeeting(id: number): Promise<Result> {
  return run(async () => {
    const [meeting] = await db.select().from(meetings).where(eq(meetings.id, id));
    if (meeting?.googleEventId) await deleteMeetEvent(meeting.googleEventId);
    await db.delete(meetings).where(eq(meetings.id, id));
  });
}

export type CrmNotification = {
  id: string;
  kind: "meeting" | "reply" | "schedule" | "click";
  title: string;
  detail: string;
  href: string;
  at: string;
  seen?: boolean; // already counted when Bauti opened the bell
};

// For the bell in the admin header: today's and tomorrow's meetings, studios
// that asked for a meeting, and replies waiting for an answer.
export async function getNotifications(): Promise<CrmNotification[]> {
  try {
    await requireAdmin();
    await ensureTable();
    const now = Date.now();
    const [ownMeetings, studioRows, messages] = await Promise.all([
      db.select().from(meetings).where(gte(meetings.startsAt, new Date(now - 2 * 3_600_000))),
      db.select().from(studios),
      db.select().from(studioMessages),
    ]);
    const meetingRows: CalendarMeeting[] = [
      ...ownMeetings,
      ...(await googleMeetings(
        studioRows,
        new Set(ownMeetings.map((m) => m.googleEventId).filter(Boolean)),
        new Date(now - 2 * 3_600_000),
        new Date(now + 36 * 3_600_000)
      )),
    ];
    const names = new Map(studioRows.map((s) => [s.id, s.name]));
    const [dismissed, seen] = await Promise.all([getDismissed(), getSeen()]);
    const out: CrmNotification[] = [];
    for (const m of meetingRows) {
      const t = new Date(m.startsAt).getTime();
      if (t - now > 36 * 3_600_000) continue;
      out.push({
        id: `m${m.googleEventId || m.id}`,
        kind: "meeting",
        title: m.title,
        detail: `${m.studioId ? names.get(m.studioId) ?? "" : ""}`,
        href: "/admin/studios?tab=calendario",
        at: new Date(m.startsAt).toISOString(),
      });
    }
    const upcoming = new Set(meetingRows.map((m) => m.studioId));
    const lastBy = new Map<number, StudioMessageRow>();
    for (const msg of messages) {
      const prev = lastBy.get(msg.studioId);
      if (!prev || new Date(msg.sentAt) > new Date(prev.sentAt)) lastBy.set(msg.studioId, msg);
    }
    for (const s of studioRows) {
      if (s.status === "discarded" || s.status === "rejected") continue;
      if (s.interest === "meeting" && !upcoming.has(s.id)) {
        out.push({
          id: `s${s.id}`,
          kind: "schedule",
          title: `${s.name} quiere una reunión`,
          detail: s.interestSummary,
          href: `/admin/studios?tab=calendario&new=${s.id}`,
          at: (lastBy.get(s.id)?.sentAt ?? s.updatedAt).toISOString(),
        });
      }
      const last = lastBy.get(s.id);
      if (last?.direction === "in" && !dismissed.has(last.id)) {
        out.push({
          id: `r${s.id}`,
          kind: "reply",
          title: last.id.startsWith("web-") ? `${s.name} te escribió desde la web` : `${s.name} te escribió`,
          detail: last.snippet.slice(0, 100),
          href: `/admin/studios?tab=estudios&studio=${s.id}#studio-${s.id}`,
          at: new Date(last.sentAt).toISOString(),
        });
      }
    }
    // Someone opened a link we sent them in the last 24 h: a good moment to write.
    const recentClicks = (await db.select().from(linkClicks)).filter(
      (c) => !c.suspect && now - new Date(c.clickedAt).getTime() < 24 * 3_600_000
    );
    const clickedBy = new Map<number, LinkClickRow>();
    for (const c of recentClicks) {
      const prev = clickedBy.get(c.studioId);
      if (!prev || new Date(c.clickedAt) > new Date(prev.clickedAt)) clickedBy.set(c.studioId, c);
    }
    for (const [studioId, c] of clickedBy) {
      out.push({
        id: `c${studioId}`,
        kind: "click",
        title: `${names.get(studioId) ?? "Un estudio"} abrió tu link`,
        detail: c.url.replace(/^https:\/\/(www\.)?/, ""),
        href: `/admin/studios?tab=estudios&studio=${studioId}#studio-${studioId}`,
        at: new Date(c.clickedAt).toISOString(),
      });
    }
    const order = { meeting: 0, schedule: 1, reply: 2, click: 3 } as const;
    return out
      .map((n) => ({ ...n, seen: seen.bell.has(bellKey(n)) }))
      .sort((a, b) => order[a.kind] - order[b.kind] || a.at.localeCompare(b.at));
  } catch {
    return [];
  }
}

// The bell was opened: what it shows stops counting as new.
export async function markNotificationsSeen(keys: string[]): Promise<Result> {
  return run(() => markBell(keys.slice(0, 200)));
}

// Bandeja: an inbound mail that needs no answer ("Descartar"), or undo it.
export async function dismissMessage(messageId: string, dismissed = true): Promise<Result> {
  return run(async () => {
    await setDismissed(messageId, dismissed);
    revalidatePath("/admin", "layout");
  });
}

// Seguimiento tab: we recontacted a studio (or just postpone it) and choose
// when it should come back to the follow-up list.
export async function scheduleFollowUp(
  id: number,
  nextAtIso: string,
  logContact: boolean
): Promise<Result> {
  const nextAt = new Date(nextAtIso);
  if (Number.isNaN(nextAt.getTime())) return { error: "Elegí la fecha del próximo recontacto." };
  return run(async () => {
    const [studio] = await db.select().from(studios).where(eq(studios.id, id));
    if (!studio) throw new Error("No encontré el estudio.");
    if (logContact) {
      const now = new Date();
      await db
        .insert(studioMessages)
        .values({
          id: `manual-${id}-${now.getTime()}`,
          studioId: id,
          direction: "out",
          sentAt: now,
          subject: "Recontacto (seguimiento)",
          snippet: "",
        })
        .onConflictDoNothing();
    }
    await db
      .update(studios)
      .set({
        nextFollowUp: nextAt,
        status: ["pending", "no_reply"].includes(studio.status) ? "sent" : studio.status,
        ...(logContact ? { lastContactAt: new Date() } : {}),
        updatedAt: new Date(),
      })
      .where(eq(studios.id, id));
  });
}

// The studio said no: it leaves the follow-up list for good.
export async function markRejected(id: number): Promise<Result> {
  return run(() =>
    db
      .update(studios)
      .set({ status: "rejected", nextFollowUp: null, updatedAt: new Date() })
      .where(eq(studios.id, id))
  );
}

export async function getRates(): Promise<Rates> {
  const stored = await kvGet<Partial<Rates>>("crm_rates");
  return withRanges({ ...DEFAULT_RATES, ...(stored ?? {}) });
}

// Always stores minHours (equal to hours when there is no range), so the
// one-time switch to ranges in withRanges never overrides an edited package.
function hoursRange(p: Rates["packages"][number]) {
  const hours = Math.max(0.5, Number(p.hours) || 1);
  const lo = Number(p.minHours);
  return { hours, minHours: lo > 0 && lo < hours ? lo : hours };
}

export async function saveRates(rates: Rates): Promise<Result> {
  return run(() =>
    kvSet("crm_rates", {
      hourly: Math.max(1, Number(rates.hourly) || 25),
      currency: rates.currency.trim() || "USD",
      packages: rates.packages
        .filter((p) => p.name.trim())
        .map((p, i) => ({
          id: p.id || `p${i}`,
          name: p.name.trim(),
          nameEn: p.nameEn.trim() || p.name.trim(),
          ...hoursRange(p),
        })),
    })
  );
}

// Studios loaded with only a website get the email from their contact page;
// the website is kept in the notes. Runs once per studio (only while the
// contact is not an email yet).
async function fillFoundEmails() {
  const rows = await db.select().from(studios);
  for (const s of rows) {
    const email = FOUND_EMAILS[s.name];
    if (!email || isEmail(s.contact)) continue;
    const notes = [s.notes, s.contact ? `Web/contacto: ${s.contact}` : ""].filter(Boolean).join("\n");
    await db
      .update(studios)
      .set({ contact: email, notes, updatedAt: new Date() })
      .where(eq(studios.id, s.id));
  }
}

// "Clientes potenciales": each brand in POTENTIAL_BRANDS is added once (kv
// keeps the names already added, so one Bauti deletes doesn't come back).
async function addPotentialBrands() {
  await removeRetiredBrands();
  const added = new Set((await kvGet<string[]>("potential_brands_added")) ?? []);
  // The first 10 went in with the v1 flag, before the list of names existed.
  if (added.size === 0 && (await kvGet<boolean>("potential_brands_v1"))) {
    POTENTIAL_BRANDS.slice(0, 10).forEach((b) => added.add(b.name));
  }
  const pending = POTENTIAL_BRANDS.filter((b) => !added.has(b.name));
  if (pending.length === 0) return;
  const rows = await db.select().from(studios);
  const names = new Set(rows.map((s) => s.name.trim().toLowerCase()));
  const fresh = pending.filter((b) => !names.has(b.name.toLowerCase()));
  if (fresh.length > 0) {
    await db.insert(studios).values(
      fresh.map((b) => ({
        name: b.name,
        location: b.location,
        language: b.language,
        priority: 2,
        services: b.services,
        whatTheyDo: b.whatTheyDo,
        offerNote: b.offerNote,
        contact: b.contact,
        status: "pending",
        notes: `Web: ${b.website} · ${b.followers ?? "Seguidores sin confirmar (10 a 50 mil)."}`,
        segment: "brand",
        category: b.category,
        instagram: b.instagram,
      }))
    );
  }
  pending.forEach((b) => added.add(b.name));
  await kvSet("potential_brands_added", [...added]);
}

// Brands Bauti asked to take off the list. Each name is removed once, and
// only while it is still uncontacted, so no conversation is lost.
async function removeRetiredBrands() {
  const done = new Set((await kvGet<string[]>("potential_brands_removed")) ?? []);
  const todo = REMOVED_BRANDS.filter((n) => !done.has(n));
  if (todo.length === 0) return;
  const rows = await db.select().from(studios).where(eq(studios.segment, "brand"));
  for (const s of rows) {
    if (todo.includes(s.name) && s.status === "pending") await deleteStudioRows(s.id);
  }
  todo.forEach((n) => done.add(n));
  await kvSet("potential_brands_removed", [...done]);
}

async function deleteStudioRows(id: number) {
  await db.delete(studioMessages).where(eq(studioMessages.studioId, id));
  await db.delete(studios).where(eq(studios.id, id));
}

// Studios that answered before the CRM existed (see lib/studios/replied-studios).
// Added once; a studio already loaded (same name or email) is left as it is.
async function addRepliedStudios() {
  if (await kvGet<boolean>("replied_studios_v1")) return;
  const rows = await db.select().from(studios);
  const names = new Set(rows.map((s) => s.name.trim().toLowerCase()));
  const contacts = new Set(rows.map((s) => s.contact.trim().toLowerCase()));
  const fresh = REPLIED_STUDIOS.filter(
    (s) => !names.has(s.name.toLowerCase()) && !contacts.has(s.contact.toLowerCase())
  );
  if (fresh.length > 0) {
    const now = new Date();
    await db.insert(studios).values(
      fresh.map((s) => ({
        name: s.name,
        location: s.location,
        language: s.language,
        priority: s.priority,
        services: s.services,
        whatTheyDo: s.whatTheyDo,
        contact: s.contact,
        status: "replied",
        notes: s.notes,
        interest: s.interest,
        interestSummary: s.interestSummary,
        interestCheckedAt: now,
        lastContactAt: new Date(s.lastContactAt),
      }))
    );
  }
  await kvSet("replied_studios_v1", true);
}
