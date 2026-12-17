import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { studioMessages, studios, type StudioRow } from "@/lib/db/schema";
import { isEmail } from "@/lib/studios/templates";
import {
  addresses,
  getGmailConnection,
  gmailAccessToken,
  gmailGet,
  header,
  plainText,
  stripQuoted,
  type GmailMessage,
} from "./gmail";
import { classifyInterest, INTEREST_VERSION } from "./interest";
import { kvGet, kvSet } from "./kv";
import { ensureCrmTables } from "./setup";

const GENERIC_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "yahoo.com",
  "icloud.com",
  "me.com",
  "proton.me",
  "protonmail.com",
]);

// Email addresses and domains that identify a studio in the inbox.
export function studioKeys(studio: Pick<StudioRow, "contact">): string[] {
  const c = studio.contact.trim().toLowerCase().replace(/^formulario en\s+/, "");
  if (!c) return [];
  if (isEmail(c)) {
    const domain = c.split("@")[1]!;
    return GENERIC_DOMAINS.has(domain) ? [c] : [c, domain];
  }
  try {
    const host = new URL(c.startsWith("http") ? c : `https://${c}`).hostname.replace(/^www\./, "");
    return host.includes(".") ? [host] : [];
  } catch {
    return [];
  }
}

function matchStudio(address: string, keys: Map<string, number>) {
  if (keys.has(address)) return keys.get(address)!;
  const domain = address.split("@")[1] ?? "";
  for (const [key, id] of keys) {
    if (!key.includes("@") && (domain === key || domain.endsWith(`.${key}`))) return id;
  }
  return null;
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>) {
  const out: R[] = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const item = items[i++]!;
        out.push(await fn(item));
      }
    })
  );
  return out;
}

export type SyncResult = {
  connected: boolean;
  skipped?: boolean;
  newMessages?: number;
  classified?: number;
  lastSync?: string | null;
  error?: string;
};

export async function syncGmail({ force = false } = {}): Promise<SyncResult> {
  await ensureCrmTables();
  const connection = await getGmailConnection();
  if (!connection) return { connected: false };

  const lastSync = await kvGet<string>("gmail_last_sync");
  if (!force && lastSync && Date.now() - new Date(lastSync).getTime() < 60_000) {
    return { connected: true, skipped: true, lastSync };
  }

  const all = await db.select().from(studios);
  const keys = new Map<string, number>();
  for (const s of all) for (const k of studioKeys(s)) keys.set(k, s.id);
  const now = new Date().toISOString();
  if (keys.size === 0) {
    await kvSet("gmail_last_sync", now);
    return { connected: true, newMessages: 0, classified: 0, lastSync: now };
  }

  const token = await gmailAccessToken(connection);
  const terms = [...keys.keys()].map((k) => `from:${k} to:${k} cc:${k}`).join(" ");
  const ids: { id: string }[] = [];
  let pageToken: string | undefined;
  do {
    const params = new URLSearchParams({ q: `{${terms}} newer_than:1y`, maxResults: "100" });
    if (pageToken) params.set("pageToken", pageToken);
    const page = await gmailGet<{ messages?: { id: string }[]; nextPageToken?: string }>(
      token,
      "messages",
      params
    );
    ids.push(...(page.messages ?? []));
    pageToken = page.nextPageToken;
  } while (pageToken && ids.length < 500);

  const known = new Set<string>();
  if (ids.length > 0) {
    const rows = await db
      .select({ id: studioMessages.id })
      .from(studioMessages)
      .where(inArray(studioMessages.id, ids.map((m) => m.id)));
    rows.forEach((r) => known.add(r.id));
  }
  const fresh = ids.filter((m) => !known.has(m.id));

  const me = connection.email;
  const metaParams = new URLSearchParams({ format: "metadata" });
  for (const h of ["From", "To", "Cc", "Subject"]) metaParams.append("metadataHeaders", h);

  const messages = await mapLimit(fresh, 8, (m) =>
    gmailGet<GmailMessage>(token, `messages/${m.id}`, metaParams)
  );

  const inserts = [];
  for (const msg of messages) {
    const from = addresses(header(msg, "From"));
    const outbound = from.includes(me);
    const others = outbound
      ? [...addresses(header(msg, "To")), ...addresses(header(msg, "Cc"))]
      : from;
    let studioId: number | null = null;
    let counterpart = "";
    for (const a of others) {
      studioId = matchStudio(a, keys);
      if (studioId) {
        counterpart = a;
        break;
      }
    }
    if (!studioId) continue;
    inserts.push({
      id: msg.id,
      studioId,
      direction: outbound ? "out" : "in",
      sentAt: new Date(Number(msg.internalDate ?? Date.now())),
      subject: header(msg, "Subject").slice(0, 300),
      snippet: (msg.snippet ?? "").slice(0, 500),
      threadId: msg.threadId,
      counterpart,
    });
  }
  if (inserts.length > 0) {
    await db.insert(studioMessages).values(inserts).onConflictDoNothing();
  }

  // When the interest rules change, classify every last reply again.
  const reclassify = (await kvGet<string>("interest_version")) !== INTEREST_VERSION;

  // Update each studio's stage from its conversation.
  let classified = 0;
  for (const studio of all) {
    const history = await db
      .select()
      .from(studioMessages)
      .where(eq(studioMessages.studioId, studio.id))
      .orderBy(desc(studioMessages.sentAt));
    if (history.length === 0) continue;
    const lastOut = history.find((m) => m.direction === "out");
    const lastIn = history.find((m) => m.direction === "in");
    const update: Partial<StudioRow> = {};
    if (lastIn && ["pending", "sent", "no_reply"].includes(studio.status)) update.status = "replied";
    else if (!lastIn && lastOut && studio.status === "pending") update.status = "sent";
    if (lastOut && (!studio.lastContactAt || lastOut.sentAt > studio.lastContactAt)) {
      update.lastContactAt = lastOut.sentAt;
    }

    // Read their newest reply and rate their interest (once per reply).
    if (
      lastIn &&
      process.env.ANTHROPIC_API_KEY &&
      (reclassify || !studio.interestCheckedAt || lastIn.sentAt > studio.interestCheckedAt)
    ) {
      try {
        const full = await gmailGet<GmailMessage>(token, `messages/${lastIn.id}`);
        const text = stripQuoted(plainText(full.payload)) || lastIn.snippet;
        const result = await classifyInterest(studio.name, text, lastIn.sentAt);
        if (result) {
          update.interest = result.interest;
          update.interestSummary = result.summary;
          const proposed = result.proposedMeeting ? new Date(result.proposedMeeting) : null;
          update.proposedMeeting =
            proposed && !Number.isNaN(proposed.getTime()) ? proposed.toISOString() : "";
          update.interestCheckedAt = new Date();
          classified++;
        }
      } catch (err) {
        console.error("CRM interest", studio.name, (err as Error).message);
      }
    }

    if (Object.keys(update).length > 0) {
      await db
        .update(studios)
        .set({ ...update, updatedAt: new Date() })
        .where(eq(studios.id, studio.id));
    }
  }

  if (reclassify && process.env.ANTHROPIC_API_KEY) await kvSet("interest_version", INTEREST_VERSION);
  await kvSet("gmail_last_sync", now);
  return { connected: true, newMessages: inserts.length, classified, lastSync: now };
}
