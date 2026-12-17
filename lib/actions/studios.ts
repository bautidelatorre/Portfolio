"use server";

import { asc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { studios, type StudioRow } from "@/lib/db/schema";
import { auth } from "@/lib/auth";
import { STUDIO_SEED } from "@/lib/studios/seed";

async function requireAdmin() {
  const session = await auth();
  if (!session) throw new Error("Not authorized");
}

// The table is created here on first use, since migrations are not run
// automatically on deploy.
let tableReady: Promise<unknown> | null = null;
function ensureTable() {
  tableReady ??= db
    .execute(
      sql`CREATE TABLE IF NOT EXISTS studios (
        id serial PRIMARY KEY,
        name text NOT NULL,
        location text NOT NULL DEFAULT '',
        language text NOT NULL DEFAULT 'en',
        priority integer NOT NULL DEFAULT 2,
        services text NOT NULL DEFAULT '',
        what_they_do text NOT NULL DEFAULT '',
        offer_note text NOT NULL DEFAULT '',
        contact text NOT NULL DEFAULT '',
        status text NOT NULL DEFAULT 'pending',
        notes text NOT NULL DEFAULT '',
        last_contact_at timestamp,
        created_at timestamp NOT NULL DEFAULT now(),
        updated_at timestamp NOT NULL DEFAULT now()
      )`
    )
    .catch((err) => {
      tableReady = null;
      throw err;
    });
  return tableReady;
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
  return run(() => db.insert(studios).values(values));
}

export async function updateStudio(id: number, input: StudioInput): Promise<Result> {
  const values = clean(input);
  if (!values.name) return { error: "Falta el nombre del estudio." };
  return run(() =>
    db.update(studios).set({ ...values, updatedAt: new Date() }).where(eq(studios.id, id))
  );
}

export async function setStudioStatus(id: number, status: string): Promise<Result> {
  return run(() =>
    db
      .update(studios)
      .set({
        status,
        updatedAt: new Date(),
        ...(status === "sent" ? { lastContactAt: new Date() } : {}),
      })
      .where(eq(studios.id, id))
  );
}

export async function deleteStudio(id: number): Promise<Result> {
  return run(() => db.delete(studios).where(eq(studios.id, id)));
}

export async function seedStudios(): Promise<Result> {
  return run(async () => {
    const existing = await db.select({ name: studios.name }).from(studios);
    const names = new Set(existing.map((s) => s.name.toLowerCase()));
    const missing = STUDIO_SEED.filter((s) => !names.has(s.name.toLowerCase()));
    if (missing.length > 0) await db.insert(studios).values(missing);
  });
}
