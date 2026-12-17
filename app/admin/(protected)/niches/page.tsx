import { getProjects } from "@/lib/actions/projects";
import { getNicheConfig } from "@/lib/actions/niches";
import { NicheEditor } from "@/components/admin/NicheEditor";
import { guessProjectNiches, resolvedNiches } from "@/lib/niches";

export default async function NichesPage() {
  const [projects, config] = await Promise.all([getProjects(), getNicheConfig()]);
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-semibold">Nichos</h1>
      <p className="mt-1 text-sm text-muted">
        La sección “Niche” de la web agrupa los proyectos por rubro. Cada nicho tiene su link para mandarle a un cliente.
        Los proyectos sin marcar a mano usan la clasificación automática.
      </p>
      <NicheEditor
        projects={projects.map((p) => ({
          slug: p.slug,
          title: p.title,
          cover: p.images[0]?.url ?? "",
          guess: guessProjectNiches(p),
        }))}
        niches={resolvedNiches(config)}
        config={config}
      />
    </div>
  );
}
