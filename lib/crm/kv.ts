import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { adminKv } from "@/lib/db/schema";
import { ensureCrmTables } from "./setup";

export async function kvGet<T>(key: string): Promise<T | null> {
  await ensureCrmTables();
  const rows = await db.select().from(adminKv).where(eq(adminKv.key, key));
  return rows[0] ? (rows[0].value as T) : null;
}

export async function kvSet(key: string, value: unknown) {
  await ensureCrmTables();
  await db
    .insert(adminKv)
    .values({ key, value, updatedAt: new Date() })
    .onConflictDoUpdate({ target: adminKv.key, set: { value, updatedAt: new Date() } });
}

export async function kvDelete(key: string) {
  await ensureCrmTables();
  await db.delete(adminKv).where(eq(adminKv.key, key));
}

export type CrmGoals = {
  dailyNewEmails: number; // first contacts to send per day
  replyWithinHours: number; // answer studios within this many hours
  followUpAfterDays: number; // follow up when they haven't answered
};

export const DEFAULT_GOALS: CrmGoals = {
  dailyNewEmails: 3,
  replyWithinHours: 24,
  followUpAfterDays: 15,
};

export async function getGoals(): Promise<CrmGoals> {
  const stored = (await kvGet<Partial<CrmGoals> & { v?: number }>("crm_goals")) ?? {};
  // Goals saved before v2 kept the old 7-day follow-up default; Bauti set 15.
  if (!stored.v && stored.followUpAfterDays === 7) delete stored.followUpAfterDays;
  const { v: _v, ...goals } = stored;
  void _v;
  return { ...DEFAULT_GOALS, ...goals };
}
