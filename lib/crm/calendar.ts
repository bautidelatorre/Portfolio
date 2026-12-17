// Google Calendar events with an automatic Google Meet link, created with the
// same Google connection as Gmail (needs the calendar.events permission).

import { getGmailConnection, gmailAccessToken, canMeet } from "./gmail";
import { TZ } from "./time";

const API = "https://www.googleapis.com/calendar/v3/calendars/primary/events";

type EventInput = {
  title: string;
  startsAt: Date;
  durationMin: number;
  notes: string;
  attendee?: string; // only when Bauti chooses to send the invitation
};

type CalendarEvent = {
  id: string;
  hangoutLink?: string;
  conferenceData?: { entryPoints?: { entryPointType: string; uri: string }[] };
};

export async function meetAvailable() {
  return canMeet(await getGmailConnection());
}

async function token() {
  const connection = await getGmailConnection();
  if (!connection || !canMeet(connection)) {
    throw new Error("Falta el permiso de Google Calendar. Reconectá Gmail en Ajustes.");
  }
  return gmailAccessToken(connection);
}

export async function createMeetEvent(input: EventInput) {
  const accessToken = await token();
  const end = new Date(input.startsAt.getTime() + input.durationMin * 60_000);
  const params = new URLSearchParams({
    conferenceDataVersion: "1",
    sendUpdates: input.attendee ? "all" : "none",
  });
  const res = await fetch(`${API}?${params}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      summary: input.title,
      description: input.notes,
      start: { dateTime: input.startsAt.toISOString(), timeZone: TZ },
      end: { dateTime: end.toISOString(), timeZone: TZ },
      attendees: input.attendee ? [{ email: input.attendee }] : undefined,
      conferenceData: {
        createRequest: {
          requestId: `crm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          conferenceSolutionKey: { type: "hangoutsMeet" },
        },
      },
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    if (res.status === 403 && text.includes("accessNotConfigured")) {
      throw new Error("Falta activar la Google Calendar API en Google Cloud (ver Ajustes).");
    }
    throw new Error(`Google Calendar ${res.status}: ${text.slice(0, 200)}`);
  }
  const event = (await res.json()) as CalendarEvent;
  const link =
    event.hangoutLink ||
    event.conferenceData?.entryPoints?.find((e) => e.entryPointType === "video")?.uri ||
    "";
  return { id: event.id, link };
}

export async function deleteMeetEvent(eventId: string) {
  const accessToken = await token();
  const res = await fetch(`${API}/${encodeURIComponent(eventId)}?sendUpdates=all`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok && res.status !== 404 && res.status !== 410) {
    throw new Error(`Google Calendar ${res.status}`);
  }
}

// Events created straight in Google Calendar (by Bauti or from the project
// chat) also show up in the CRM calendar and the bell. Read-only here.
export type CalendarMeeting = {
  id: number;
  studioId: number | null;
  title: string;
  startsAt: Date;
  durationMin: number;
  link: string;
  notes: string;
  googleEventId: string;
  createdAt: Date;
  external?: boolean;
  htmlLink?: string;
};

type ListedEvent = CalendarEvent & {
  summary?: string;
  description?: string;
  htmlLink?: string;
  status?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  attendees?: { email?: string }[];
  created?: string;
};

const cache = new Map<string, { at: number; events: ListedEvent[] }>();

async function listEvents(from: Date, to: Date) {
  const key = `${from.toISOString().slice(0, 13)}|${to.toISOString().slice(0, 13)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 60_000) return hit.events;
  const connection = await getGmailConnection();
  if (!connection || !canMeet(connection)) return [];
  const accessToken = await gmailAccessToken(connection);
  const params = new URLSearchParams({
    timeMin: from.toISOString(),
    timeMax: to.toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "250",
  });
  const res = await fetch(`${API}?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google Calendar ${res.status}`);
  const events = ((await res.json()) as { items?: ListedEvent[] }).items ?? [];
  if (cache.size > 20) cache.clear();
  cache.set(key, { at: Date.now(), events });
  return events;
}

export async function googleMeetings(
  studios: { id: number; contact: string }[],
  knownEventIds: Set<string>,
  from: Date,
  to: Date
): Promise<CalendarMeeting[]> {
  try {
    const events = await listEvents(from, to);
    const byEmail = new Map(studios.map((s) => [s.contact.trim().toLowerCase(), s.id]));
    return events
      .filter((e) => e.status !== "cancelled" && e.start?.dateTime && !knownEventIds.has(e.id))
      .map((e, i) => {
        const start = new Date(e.start!.dateTime!);
        const end = e.end?.dateTime ? new Date(e.end.dateTime) : new Date(start.getTime() + 30 * 60_000);
        const studioId =
          e.attendees?.map((a) => byEmail.get(a.email?.toLowerCase() ?? "")).find((id) => id !== undefined) ?? null;
        return {
          id: -(i + 1),
          studioId,
          title: e.summary || "(sin título)",
          startsAt: start,
          durationMin: Math.max(5, Math.round((end.getTime() - start.getTime()) / 60_000)),
          link:
            e.hangoutLink ||
            e.conferenceData?.entryPoints?.find((p) => p.entryPointType === "video")?.uri ||
            "",
          notes: (e.description ?? "").replace(/<[^>]+>/g, " ").trim(),
          googleEventId: e.id,
          createdAt: e.created ? new Date(e.created) : start,
          external: true,
          htmlLink: e.htmlLink,
        };
      });
  } catch {
    // Expired token or no permission: the CRM keeps working with its own meetings.
    return [];
  }
}
