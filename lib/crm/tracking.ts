// Short tracked links for the mails sent from the CRM: /r/<code> logs the
// click and redirects to the real address.
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { linkClicks, trackedLinks } from "@/lib/db/schema";
import { ensureCrmTables } from "./setup";
import { SITE_URL } from "@/lib/niches";

// Only Bauti's own pages are tracked (web, niches, Behance).
const TRACKABLE = /(https:\/\/bautidelatorre\.vercel\.app[^\s)>\]]*|https:\/\/(?:www\.)?behance\.net\/bautistadelatorre[^\s)>\]]*)/g;

function newCode() {
  return randomBytes(5).toString("base64url");
}

export async function trackLinks(studioId: number, body: string) {
  await ensureCrmTables();
  const urls = [...new Set(body.match(TRACKABLE) ?? [])].map((u) => u.replace(/[.,;:!?]+$/, ""));
  let out = body;
  for (const url of urls) {
    const code = newCode();
    await db.insert(trackedLinks).values({ code, studioId, url });
    out = out.split(url).join(`${SITE_URL}/r/${code}`);
  }
  return out;
}

const BOT = /bot|crawler|spider|preview|scanner|safelinks|proofpoint|mimecast|barracuda|google-safety|facebookexternalhit|slurp|curl|wget|python|headless/i;

export async function resolveClick(code: string, userAgent: string) {
  await ensureCrmTables();
  const [link] = await db.select().from(trackedLinks).where(eq(trackedLinks.code, code));
  if (!link) return null;
  // Link scanners open links right after delivery; real people rarely do it in
  // under a minute. Those clicks are kept but flagged.
  const suspect = BOT.test(userAgent) || Date.now() - new Date(link.createdAt).getTime() < 60_000;
  await db.insert(linkClicks).values({
    code,
    studioId: link.studioId,
    url: link.url,
    userAgent: userAgent.slice(0, 300),
    suspect,
  });
  return link.url;
}
