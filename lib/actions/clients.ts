"use server";

import { asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { clientJobs, clients, type ClientJobRow, type ClientRow } from "@/lib/db/schema";
import { auth } from "@/lib/auth";
import { ensureCrmTables } from "@/lib/crm/setup";
import { DANI_CONTACT } from "@/lib/studios/replied-studios";

type Result = { error?: string };

async function run(fn: () => Promise<unknown>): Promise<Result> {
  try {
    if (!(await auth())) throw new Error("Not authorized");
    await ensureCrmTables();
    await fn();
    revalidatePath("/admin/studios");
    return {};
  } catch (err) {
    return { error: (err as Error).message };
  }
}

export async function getClients(): Promise<{ clients: ClientRow[]; jobs: ClientJobRow[] }> {
  if (!(await auth())) throw new Error("Not authorized");
  await ensureCrmTables();
  let rows = await db.select().from(clients).orderBy(asc(clients.createdAt));
  if (rows.length === 0) {
    // Start with the current client.
    await db.insert(clients).values({
      name: "Dani",
      contact: DANI_CONTACT,
      hourlyRate: 25,
      notes: "Cliente actual: estudio del exterior. Completá contacto y trabajos en curso.",
    });
    rows = await db.select().from(clients).orderBy(asc(clients.createdAt));
  }
  const dani = rows.find((c) => c.name === "Dani" && !c.contact.trim());
  if (dani) {
    await db.update(clients).set({ contact: DANI_CONTACT }).where(eq(clients.id, dani.id));
    dani.contact = DANI_CONTACT;
  }
  const jobs = await db.select().from(clientJobs).orderBy(asc(clientJobs.createdAt));
  return { clients: rows, jobs };
}

export type ClientInput = { name: string; contact: string; hourlyRate: number; notes: string; active: boolean };

export async function saveClient(id: number | null, input: ClientInput): Promise<Result> {
  if (!input.name.trim()) return { error: "Falta el nombre del cliente." };
  const values = {
    name: input.name.trim(),
    contact: input.contact.trim(),
    hourlyRate: Math.max(1, Math.round(input.hourlyRate) || 25),
    notes: input.notes.trim(),
    active: input.active,
  };
  return run(() =>
    id ? db.update(clients).set(values).where(eq(clients.id, id)) : db.insert(clients).values(values)
  );
}

export type JobInput = { title: string; hours: number; rate: number; dueDate: string | null; notes: string };

export async function addJob(clientId: number, input: JobInput): Promise<Result> {
  if (!input.title.trim()) return { error: "Falta el nombre del trabajo." };
  return run(() =>
    db.insert(clientJobs).values({
      clientId,
      title: input.title.trim(),
      hours: Math.max(0, Number(input.hours) || 0),
      rate: Math.max(1, Math.round(input.rate) || 25),
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      notes: input.notes.trim(),
    })
  );
}

export async function updateJob(id: number, input: Partial<JobInput>): Promise<Result> {
  return run(() =>
    db
      .update(clientJobs)
      .set({
        ...(input.title !== undefined ? { title: input.title.trim() } : {}),
        ...(input.hours !== undefined ? { hours: Math.max(0, Number(input.hours) || 0) } : {}),
        ...(input.rate !== undefined ? { rate: Math.max(1, Math.round(input.rate) || 25) } : {}),
        ...(input.dueDate !== undefined ? { dueDate: input.dueDate ? new Date(input.dueDate) : null } : {}),
        ...(input.notes !== undefined ? { notes: input.notes.trim() } : {}),
      })
      .where(eq(clientJobs.id, id))
  );
}

const STEPS = ["in_progress", "delivered", "invoiced", "paid"] as const;

// Moves a job along: in progress → delivered → invoiced → paid (or back).
export async function setJobStatus(id: number, status: string): Promise<Result> {
  if (!STEPS.includes(status as (typeof STEPS)[number])) return { error: "Estado inválido." };
  const i = STEPS.indexOf(status as (typeof STEPS)[number]);
  const now = new Date();
  return run(async () => {
    const [job] = await db.select().from(clientJobs).where(eq(clientJobs.id, id));
    if (!job) throw new Error("No encontré el trabajo.");
    await db
      .update(clientJobs)
      .set({
        status,
        deliveredAt: i >= 1 ? job.deliveredAt ?? now : null,
        invoicedAt: i >= 2 ? job.invoicedAt ?? now : null,
        paidAt: i >= 3 ? job.paidAt ?? now : null,
      })
      .where(eq(clientJobs.id, id));
  });
}

export async function deleteJob(id: number): Promise<Result> {
  return run(() => db.delete(clientJobs).where(eq(clientJobs.id, id)));
}
