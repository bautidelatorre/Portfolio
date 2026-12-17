import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getPublicProjects, projectCover, publicNiches } from "@/lib/site-data";
import type { Project } from "@/lib/types";

// Link-preview card (1200x630) for the home page, a project (?project=<slug>)
// or a niche (?niche=<slug>), in the site's black / DM Mono style.
const W = 1200;
const H = 630;
const LEFT = 760;

async function toDataUrl(src: string | undefined, base: string, width: number, height: number) {
  if (!src) return null;
  try {
    const res = await fetch(new URL(src, base), { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    // Satori can't draw webp, so every cover goes through sharp as a JPEG.
    const jpg = await sharp(Buffer.from(await res.arrayBuffer()))
      .resize(width * 2, height * 2, { fit: "cover" })
      .jpeg({ quality: 80 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpg.toString("base64")}`;
  } catch {
    return null;
  }
}

function Grid({ images, cols }: { images: string[]; cols: number }) {
  const rows = Math.ceil(images.length / cols);
  const w = LEFT / cols;
  const h = H / rows;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", width: LEFT, height: H }}>
      {images.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={i} src={src} width={w} height={h} style={{ objectFit: "cover" }} alt="" />
      ))}
    </div>
  );
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const projectSlug = url.searchParams.get("project");
  const nicheSlug = url.searchParams.get("niche");
  const { projects, nicheConfig } = await getPublicProjects();

  let kicker = "Bautista de la Torre";
  let title = "Industrial Designer";
  let sub = "3D modeling · Product rendering · CGI · Furniture design";
  let picks: Project[] = projects.slice(0, 4);

  const project = projectSlug ? projects.find((p) => p.slug === projectSlug) : undefined;
  const niche = nicheSlug ? publicNiches(projects, nicheConfig).find((n) => n.slug === nicheSlug) : undefined;
  if (project) {
    title = project.title;
    sub = project.tags.join(" / ");
    picks = [project];
  } else if (niche) {
    kicker = "Bautista de la Torre — Niche";
    title = niche.label;
    sub = `${niche.projects.length} project${niche.projects.length === 1 ? "" : "s"}`;
    picks = niche.projects.slice(0, 4);
  }
  if (picks.length === 3) picks = picks.slice(0, 2);
  const cols = picks.length > 1 ? 2 : 1;
  const rows = Math.ceil(picks.length / cols) || 1;
  const images = (
    await Promise.all(
      picks.map((p) => toDataUrl(projectCover(p), url.origin, LEFT / cols, H / rows))
    )
  ).filter((s): s is string => Boolean(s));

  const fontDir = join(process.cwd(), "assets/fonts");
  const [regular, medium] = await Promise.all([
    readFile(join(fontDir, "DMMono-Regular.ttf")),
    readFile(join(fontDir, "DMMono-Medium.ttf")),
  ]);

  const response = new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: W,
          height: H,
          background: "#000",
          color: "#fff",
          fontFamily: "DM Mono",
          textTransform: "uppercase",
        }}
      >
        {images.length > 0 ? (
          <Grid images={images} cols={images.length > 1 ? 2 : 1} />
        ) : (
          <div style={{ display: "flex", width: LEFT, height: H, background: "#111" }} />
        )}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: W - LEFT,
            height: H,
            padding: "44px 40px",
            borderLeft: "1px solid rgba(255,255,255,0.15)",
          }}
        >
          <div style={{ display: "flex", fontSize: 18, color: "rgba(255,255,255,0.55)" }}>{kicker}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", fontSize: title.length > 28 ? 34 : 42, fontWeight: 500, lineHeight: 1.1 }}>
              {title}
            </div>
            <div style={{ display: "flex", fontSize: 18, lineHeight: 1.4, color: "rgba(255,255,255,0.6)" }}>
              {sub}
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 16, color: "rgba(255,255,255,0.45)" }}>
            bautidelatorre.vercel.app
          </div>
        </div>
      </div>
    ),
    {
      width: W,
      height: H,
      fonts: [
        { name: "DM Mono", data: regular, weight: 400, style: "normal" },
        { name: "DM Mono", data: medium, weight: 500, style: "normal" },
      ],
    }
  );
  response.headers.set("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
  return response;
}
