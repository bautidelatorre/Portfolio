"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveNicheConfig } from "@/lib/actions/niches";
import { nicheUrl, type NicheConfig } from "@/lib/niches";

type EditorProject = { slug: string; title: string; cover: string; guess: string[] };
type EditorNiche = { slug: string; label: string; labelEs: string; blurb: string; hidden: boolean };

const field = "mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm";

export function NicheEditor({
  projects,
  niches,
  config,
}: {
  projects: EditorProject[];
  niches: EditorNiche[];
  config: NicheConfig;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [assign, setAssign] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(projects.map((p) => [p.slug, config.assign?.[p.slug] ?? p.guess]))
  );
  const [manual, setManual] = useState<Set<string>>(() => new Set(Object.keys(config.assign ?? {})));
  const [meta, setMeta] = useState(() =>
    Object.fromEntries(niches.map((n) => [n.slug, { label: n.label, blurb: n.blurb, hidden: n.hidden }]))
  );

  function toggle(project: string, niche: string) {
    setSaved(null);
    setAssign((a) => {
      const list = a[project] ?? [];
      return { ...a, [project]: list.includes(niche) ? list.filter((n) => n !== niche) : [...list, niche] };
    });
    setManual((m) => new Set(m).add(project));
  }

  function resetProject(slug: string) {
    const p = projects.find((x) => x.slug === slug)!;
    setAssign((a) => ({ ...a, [slug]: p.guess }));
    setManual((m) => {
      const next = new Set(m);
      next.delete(slug);
      return next;
    });
  }

  function save() {
    startTransition(async () => {
      const r = await saveNicheConfig({
        assign: Object.fromEntries([...manual].filter((s) => assign[s]).map((s) => [s, assign[s]!])),
        niches: meta,
      });
      setSaved(r.error ? `Error: ${r.error}` : "Guardado ✓ (ya se ve en la web)");
      router.refresh();
    });
  }

  return (
    <div className="mt-6 space-y-8 text-sm">
      <section>
        <h2 className="text-base font-semibold">Nichos</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          {niches.map((n) => {
            const count = projects.filter((p) => assign[p.slug]?.includes(n.slug)).length;
            const m = meta[n.slug]!;
            return (
              <div key={n.slug} className={`rounded-2xl border border-border bg-white p-4 ${m.hidden ? "opacity-60" : ""}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">
                    {n.labelEs} <span className="text-muted">· {count} proyectos</span>
                  </p>
                  <label className="flex items-center gap-1 text-xs text-muted">
                    <input
                      type="checkbox"
                      checked={m.hidden}
                      onChange={(e) => setMeta({ ...meta, [n.slug]: { ...m, hidden: e.target.checked } })}
                    />
                    Ocultar
                  </label>
                </div>
                <label className="mt-2 block">
                  Nombre en la web (inglés)
                  <input value={m.label} onChange={(e) => setMeta({ ...meta, [n.slug]: { ...m, label: e.target.value } })} className={field} />
                </label>
                <label className="mt-2 block">
                  Descripción
                  <textarea rows={2} value={m.blurb} onChange={(e) => setMeta({ ...meta, [n.slug]: { ...m, blurb: e.target.value } })} className={field} />
                </label>
                <div className="mt-2 flex items-center gap-2 text-xs">
                  <code className="min-w-0 truncate rounded bg-black/5 px-1.5 py-0.5">{nicheUrl(n.slug)}</code>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(nicheUrl(n.slug));
                      setCopied(n.slug);
                    }}
                    className="underline"
                  >
                    {copied === n.slug ? "Copiado ✓" : "Copiar link"}
                  </button>
                </div>
                {count === 0 && !m.hidden && <p className="mt-2 text-xs text-muted">Sin proyectos: no se muestra en la web.</p>}
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="text-base font-semibold">Proyectos por nicho</h2>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-white">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-xs text-muted">
                <th className="p-3">Proyecto</th>
                {niches.map((n) => (
                  <th key={n.slug} className="p-3 text-center font-normal">
                    {n.labelEs}
                  </th>
                ))}
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.slug} className="border-b border-border last:border-0">
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      {p.cover && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.cover} alt="" className="h-10 w-14 rounded object-cover" />
                      )}
                      <span>{p.title}</span>
                    </div>
                  </td>
                  {niches.map((n) => (
                    <td key={n.slug} className="p-3 text-center">
                      <input
                        type="checkbox"
                        checked={assign[p.slug]?.includes(n.slug) ?? false}
                        onChange={() => toggle(p.slug, n.slug)}
                      />
                    </td>
                  ))}
                  <td className="p-3 text-xs whitespace-nowrap">
                    {manual.has(p.slug) ? (
                      <button type="button" onClick={() => resetProject(p.slug)} className="text-muted underline">
                        Volver a automático
                      </button>
                    ) : (
                      <span className="text-muted">Automático</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="sticky bottom-4 flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={isPending}
          className="rounded-full bg-foreground px-5 py-2 font-medium text-background shadow hover:opacity-85 disabled:opacity-50"
        >
          Guardar nichos
        </button>
        {saved && <span className="text-muted">{saved}</span>}
      </div>
    </div>
  );
}
