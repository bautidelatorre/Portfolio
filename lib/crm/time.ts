// Bauti works from Córdoba, Argentina; the server runs in UTC.
export const TZ = "America/Argentina/Cordoba";

export function dayKey(date: Date | string | number) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(date)); // YYYY-MM-DD
}

export function fmtTime(date: Date | string | number) {
  return new Intl.DateTimeFormat("es-AR", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(
    new Date(date)
  );
}

export function fmtDay(date: Date | string | number) {
  const text = new Intl.DateTimeFormat("es-AR", {
    timeZone: TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(date));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function fmtDateTime(date: Date | string | number) {
  return `${fmtDay(date)}, ${fmtTime(date)} h`;
}

// "YYYY-MM-DDTHH:mm" in Córdoba time, for <input type="datetime-local">.
export function toLocalInput(date: Date | string | number) {
  const d = new Date(new Date(date).getTime() - 3 * 3_600_000);
  return d.toISOString().slice(0, 16);
}

// Parses "YYYY-MM-DDTHH:mm" as Córdoba time (UTC-3, no daylight saving).
export function fromLocalInput(value: string) {
  return new Date(`${value}:00-03:00`);
}

function gcalStamp(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

// Opens Google Calendar with the event pre-filled (no extra permissions needed).
export function googleCalendarHref(m: {
  title: string;
  startsAt: Date | string;
  durationMin: number;
  notes?: string;
  link?: string;
}) {
  const start = new Date(m.startsAt);
  const end = new Date(start.getTime() + m.durationMin * 60_000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: m.title,
    dates: `${gcalStamp(start)}/${gcalStamp(end)}`,
    details: [m.notes, m.link].filter(Boolean).join("\n\n"),
    ctz: TZ,
  });
  if (m.link) params.set("location", m.link);
  return `https://calendar.google.com/calendar/render?${params}`;
}
