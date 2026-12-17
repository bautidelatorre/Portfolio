import Link from "next/link";
import { getProjectRows } from "@/lib/actions/projects";
import { ProjectTable } from "@/components/admin/ProjectTable";
import { ImportBundledProjects } from "@/components/admin/ImportBundledProjects";
import { BUNDLED_PROJECTS, SHOW_BUNDLED_PREVIEW } from "@/lib/behance-imports";

export default async function AdminDashboard() {
  const projects = await getProjectRows();
  const slugs = new Set(projects.map((p) => p.slug));
  const pendingTitles = BUNDLED_PROJECTS.filter((p) => !slugs.has(p.slug)).map((p) => p.title);

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Proyectos</h1>
        <Link
          href="/admin/projects/new"
          className="rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background transition hover:opacity-85"
        >
          Agregar proyecto
        </Link>
      </div>
      <ImportBundledProjects pendingTitles={pendingTitles} disabled={SHOW_BUNDLED_PREVIEW} />
      <div className="mt-6">
        <ProjectTable key={projects.map((p) => p.id).join(",")} projects={projects} />
      </div>
    </div>
  );
}
