"use server";

import { eq, asc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { projects, type ProjectRow } from "@/lib/db/schema";
import { auth } from "@/lib/auth";
import { Project } from "@/lib/types";

function toProject(row: ProjectRow): Project {
  return {
    id: String(row.id),
    slug: row.slug,
    title: row.title,
    description: row.description,
    tags: row.tags,
    images: row.images,
    externalUrl: row.externalUrl ?? undefined,
    featured: row.featured,
  };
}

async function requireAdmin() {
  const session = await auth();
  if (!session) throw new Error("Not authorized");
}

export async function getProjectRows(): Promise<ProjectRow[]> {
  return db
    .select()
    .from(projects)
    .orderBy(asc(projects.sortOrder), asc(projects.createdAt));
}

export async function getProjects(): Promise<Project[]> {
  const rows = await getProjectRows();
  return rows.map(toProject);
}

export async function getProjectById(id: number): Promise<ProjectRow | undefined> {
  const rows = await db.select().from(projects).where(eq(projects.id, id));
  return rows[0];
}

export type ProjectInput = {
  title: string;
  slug: string;
  description: string;
  tags: string[];
  images: { url: string; alt: string }[];
  externalUrl?: string;
  featured: boolean;
};

export async function createProject(input: ProjectInput) {
  await requireAdmin();
  await db.insert(projects).values({
    title: input.title,
    slug: input.slug,
    description: input.description,
    tags: input.tags,
    images: input.images,
    externalUrl: input.externalUrl || null,
    featured: input.featured,
  });
  revalidatePath("/");
  revalidatePath("/admin");
  redirect("/admin");
}

export async function updateProject(id: number, input: ProjectInput) {
  await requireAdmin();
  await db
    .update(projects)
    .set({
      title: input.title,
      slug: input.slug,
      description: input.description,
      tags: input.tags,
      images: input.images,
      externalUrl: input.externalUrl || null,
      featured: input.featured,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, id));
  revalidatePath("/");
  revalidatePath("/admin");
  redirect("/admin");
}

export async function deleteProject(id: number) {
  await requireAdmin();
  await db.delete(projects).where(eq(projects.id, id));
  revalidatePath("/");
  revalidatePath("/admin");
}

export async function reorderProjects(orderedIds: number[]): Promise<{ error?: string }> {
  try {
    await requireAdmin();
    await Promise.all(
      orderedIds.map((id, index) =>
        db.update(projects).set({ sortOrder: index }).where(eq(projects.id, id))
      )
    );
    revalidatePath("/");
    revalidatePath("/admin");
    return {};
  } catch (err) {
    return { error: (err as Error).message };
  }
}

export async function importBundledProjects(): Promise<{ added: number; updated: number; error?: string }> {
  try {
    await requireAdmin();
    const { BUNDLED_PROJECTS, RETIRED_SLUGS, isLegacyVersion } = await import("@/lib/behance-imports");
    const rows = await getProjectRows();
    const bySlug = new Map(rows.map((r) => [r.slug, r]));
    const pending = BUNDLED_PROJECTS.filter((p) => !bySlug.has(p.slug));
    const outdated = BUNDLED_PROJECTS.filter((p) => {
      const row = bySlug.get(p.slug);
      return row ? isLegacyVersion(p, row.images) : false;
    });
    if (pending.length > 0) {
      const maxOrder = rows.reduce((m, r) => Math.max(m, r.sortOrder), -1);
      await db.insert(projects).values(
        pending.map((p, i) => ({
          title: p.title,
          slug: p.slug,
          description: p.description,
          tags: p.tags,
          images: p.images,
          externalUrl: p.externalUrl,
          featured: false,
          sortOrder: maxOrder + 1 + i,
        }))
      );
    }
    for (const p of outdated) {
      await db
        .update(projects)
        .set({ title: p.title, description: p.description, tags: p.tags, images: p.images, updatedAt: new Date() })
        .where(eq(projects.slug, p.slug));
    }
    const retired = rows.filter((r) => RETIRED_SLUGS.includes(r.slug));
    for (const r of retired) await db.delete(projects).where(eq(projects.id, r.id));
    revalidatePath("/");
    revalidatePath("/admin");
    return { added: pending.length, updated: outdated.length + retired.length };
  } catch (err) {
    return { added: 0, updated: 0, error: (err as Error).message };
  }
}
