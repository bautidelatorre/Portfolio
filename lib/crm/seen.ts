// What Bauti has already seen in the CRM, so red counters only count new
// things: the bell (per notification) and each tab (per pending item). Also
// the inbound mails he dismissed from the Bandeja ("no hace falta responder").
// Stored in admin_kv so phone and computer share it.
import { kvGet, kvSet } from "./kv";

type SeenState = { bell: string[]; tabs: Record<string, string[]> };
const SEEN_KEY = "crm_seen";
const DISMISSED_KEY = "crm_dismissed_messages";
const KEEP = 400;

async function readSeen(): Promise<SeenState> {
  const s = await kvGet<SeenState>(SEEN_KEY);
  return { bell: s?.bell ?? [], tabs: s?.tabs ?? {} };
}

const merge = (old: string[], add: string[]) => [...new Set([...old, ...add])].slice(-KEEP);

export async function getSeen() {
  const s = await readSeen();
  return { bell: new Set(s.bell), tabs: Object.fromEntries(Object.entries(s.tabs).map(([k, v]) => [k, new Set(v)])) };
}

export async function markBell(keys: string[]) {
  const s = await readSeen();
  if (keys.every((k) => s.bell.includes(k))) return;
  await kvSet(SEEN_KEY, { ...s, bell: merge(s.bell, keys) });
}

export async function markTab(tab: string, keys: string[]) {
  const s = await readSeen();
  const old = s.tabs[tab] ?? [];
  if (keys.every((k) => old.includes(k))) return;
  await kvSet(SEEN_KEY, { ...s, tabs: { ...s.tabs, [tab]: merge(old, keys) } });
}

export async function getDismissed(): Promise<Set<string>> {
  return new Set((await kvGet<string[]>(DISMISSED_KEY)) ?? []);
}

export async function setDismissed(messageId: string, dismissed: boolean) {
  const list = (await kvGet<string[]>(DISMISSED_KEY)) ?? [];
  const next = dismissed ? merge(list, [messageId]) : list.filter((id) => id !== messageId);
  await kvSet(DISMISSED_KEY, next);
}

// Key of a bell notification: changes when the notification is about
// something new (a new mail, a new click), so it counts again.
export const bellKey = (n: { id: string; at: string }) => `${n.id}@${n.at}`;
