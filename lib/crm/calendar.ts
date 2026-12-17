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
