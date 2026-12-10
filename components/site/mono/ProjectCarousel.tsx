"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/types";

const STEP_VH = 60; // scroll distance (in vh) per project
const CELL_ASPECT = 3 / 4; // cell height / width
const LABEL_GAP = 26; // px between labels
const LABEL_WINDOW = 3; // labels shown above/below the active one

const VERT = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

// Full-screen pass that draws the project strip as a vertical column which
// flares outward toward the top and bottom of the viewport, with RGB split
// and a soft glow on the bent parts.
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D u_tex;
uniform vec2 u_res;      // canvas size in px
uniform float u_pos;     // scroll position in cells
uniform float u_count;   // number of cells
uniform float u_colW;    // column width at center, px
uniform float u_flare;   // how much the column widens at the edges
out vec4 outColor;

float wrap(float v) { return v - u_count * floor(v / u_count); }

vec3 sampleStrip(float u, float v, float bias) {
  float cell = floor(wrap(v));
  float local = fract(v);
  vec2 uv = vec2(clamp(u, 0.0, 1.0), (cell + local) / u_count);
  return texture(u_tex, uv, bias).rgb;
}

void main() {
  vec2 p = gl_FragCoord.xy;
  p.y = u_res.y - p.y;                         // top-left origin
  float cx = u_res.x * 0.5;
  float cy = u_res.y * 0.5;
  float ny = (p.y - cy) / cy;                  // -1 .. 1
  float a = abs(ny);
  float bend = pow(max(a - 0.42, 0.0) / 0.58, 2.2); // straight in the middle, curves near the edges
  float halfW = u_colW * 0.5 * (1.0 + u_flare * bend);
  float cellH = u_colW * ${CELL_ASPECT.toFixed(4)};

  // Vertical mapping: content is slightly magnified toward the edges.
  float dy = p.y - cy;
  float v = u_pos + 0.5 + dy / cellH * (1.0 - 0.18 * bend);
  float x = (p.x - cx) / halfW;                // -1 .. 1 inside the column
  float u = x * 0.5 + 0.5;

  // Chromatic aberration grows with the bend.
  float ca = 0.014 * bend;
  float inside = step(abs(x), 1.0);
  vec3 col;
  col.r = sampleStrip(u + ca * x, v + ca * 0.6 * sign(ny), 0.0).r;
  col.g = sampleStrip(u, v, 0.0).g;
  col.b = sampleStrip(u - ca * x, v - ca * 0.6 * sign(ny), 0.0).b;

  // Bent areas get a touch of blur and darkening.
  vec3 soft = sampleStrip(u, v, 3.5 * bend);
  col = mix(col, soft, 0.45 * bend);
  col *= 1.0 - 0.25 * bend;

  // Glow outside the column edges, from a heavily blurred sample.
  float d = max(abs(x) - 1.0, 0.0) * halfW;    // px beyond the edge
  vec3 glowCol = sampleStrip(clamp(u, 0.0, 1.0), v, 7.0);
  float glow = exp(-d / (10.0 + 45.0 * bend)) * (0.12 + 0.7 * bend);
  vec3 outside = glowCol * glow * vec3(1.05, 0.95, 1.1);

  vec3 color = mix(outside, col, inside);
  outColor = vec4(color, 1.0);
}`;

function proxied(url: string) {
  if (url.startsWith("/")) return url;
  return `/_next/image?url=${encodeURIComponent(url)}&w=1080&q=75`;
}

function loadImage(src: string, crossOrigin: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function loadProjectImage(url: string | undefined) {
  if (!url) return null;
  try {
    return await loadImage(proxied(url), false);
  } catch {
    try {
      return await loadImage(url, true);
    } catch {
      return null;
    }
  }
}

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) ?? "shader error");
  }
  return s;
}

export function ProjectCarousel({ projects }: { projects: Project[] }) {
  const router = useRouter();
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const target = useRef(0);
  const posRef = useRef(0);
  const [pos, setPos] = useState(0);
  const [webgl, setWebgl] = useState(true);
  const count = projects.length;

  // Scroll -> target position, eased each frame.
  useEffect(() => {
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const scrollable = el.offsetHeight - window.innerHeight;
      const progress = scrollable > 0 ? -el.getBoundingClientRect().top / scrollable : 0;
      target.current = Math.min(Math.max(progress, 0), 1) * Math.max(count - 1, 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    let raf = 0;
    const tick = () => {
      const cur = posRef.current;
      let next = cur + (target.current - cur) * 0.09;
      if (Math.abs(target.current - next) < 0.0005) next = target.current;
      posRef.current = next;
      setPos((prev) => (Math.abs(prev - next) > 0.0005 ? next : prev));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [count]);

  // WebGL renderer.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || count === 0) return;
    const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: false });
    if (!gl) {
      setWebgl(false);
      return;
    }

    let program: WebGLProgram;
    try {
      program = gl.createProgram()!;
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("link");
    } catch {
      setWebgl(false);
      return;
    }
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "u_res");
    const uPos = gl.getUniformLocation(program, "u_pos");
    const uCount = gl.getUniformLocation(program, "u_count");
    const uColW = gl.getUniformLocation(program, "u_colW");
    const uFlare = gl.getUniformLocation(program, "u_flare");

    // Build a vertical atlas: one 4:3 cell per project.
    const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    let cellW = 1024;
    while (cellW * CELL_ASPECT * count > maxTex && cellW > 256) cellW = Math.floor(cellW * 0.8);
    const cellH = Math.round(cellW * CELL_ASPECT);
    const atlas = document.createElement("canvas");
    atlas.width = cellW;
    atlas.height = cellH * count;
    const ctx = atlas.getContext("2d")!;
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, atlas.width, atlas.height);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    const upload = () => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
      gl.generateMipmap(gl.TEXTURE_2D);
    };
    upload();

    let disposed = false;
    projects.forEach(async (project, i) => {
      const img = await loadProjectImage(project.images[0]?.url);
      if (disposed) return;
      const y = i * cellH;
      if (img) {
        // object-fit: cover
        const scale = Math.max(cellW / img.width, cellH / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, y, cellW, cellH);
        ctx.clip();
        ctx.drawImage(img, (cellW - w) / 2, y + (cellH - h) / 2, w, h);
        ctx.restore();
      } else {
        ctx.fillStyle = "rgba(255,255,255,0.3)";
        ctx.font = `${Math.round(cellW / 28)}px monospace`;
        ctx.textAlign = "center";
        ctx.fillText(project.title.toUpperCase(), cellW / 2, y + cellH / 2);
      }
      upload();
    });

    let raf = 0;
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      const colW = (w < 768 ? w * 0.78 : Math.min(w * 0.36, 720)) * dpr;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uPos, posRef.current);
      gl.uniform1f(uCount, count);
      gl.uniform1f(uColW, colW);
      gl.uniform1f(uFlare, w < 768 ? 0.25 : 0.95);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
    };
  }, [projects, count]);

  // Drag on the canvas scrolls the page.
  const drag = useRef<{ y: number; moved: boolean } | null>(null);
  function onPointerDown(e: React.PointerEvent) {
    drag.current = { y: e.clientY, moved: false };
    if (e.pointerType === "mouse") (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!drag.current || e.pointerType !== "mouse") return;
    const dy = e.clientY - drag.current.y;
    if (Math.abs(dy) > 3) drag.current.moved = true;
    drag.current.y = e.clientY;
    window.scrollBy(0, -dy * 1.6);
  }
  function onPointerUp(e: React.PointerEvent) {
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved) return;
    // A click near the center opens the active project.
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    const fromCenter = Math.abs(e.clientY - (rect.top + rect.height / 2));
    if (fromCenter < rect.height * 0.25) openProject(Math.round(posRef.current));
  }

  function openProject(i: number) {
    const p = projects[i];
    if (p) router.push(`?project=${p.slug}`, { scroll: false });
  }

  function goTo(index: number) {
    const el = sectionRef.current;
    if (!el) return;
    const scrollable = el.offsetHeight - window.innerHeight;
    const top = el.offsetTop + (count > 1 ? (index / (count - 1)) * scrollable : 0);
    window.scrollTo({ top, behavior: "smooth" });
  }

  const active = Math.min(Math.max(Math.round(pos), 0), count - 1);

  function labelStyle(i: number, side: "left" | "right") {
    const d = i - pos;
    const a = Math.abs(d);
    const indent = Math.max(0, LABEL_WINDOW - a) * 7; // arc: center sits furthest in
    const opacity = a > LABEL_WINDOW + 0.5 ? 0 : Math.max(0.25, 1 - a * 0.25);
    return {
      transform: `translate(${side === "left" ? indent : -indent}px, ${d * LABEL_GAP}px)`,
      opacity,
      pointerEvents: (a > LABEL_WINDOW ? "none" : "auto") as React.CSSProperties["pointerEvents"],
    };
  }

  return (
    <section
      id="home"
      ref={sectionRef}
      aria-label="Projects"
      style={{ height: `${100 + STEP_VH * Math.max(count - 1, 0)}vh` }}
      className="relative"
    >
      <div className="sticky top-0 h-screen overflow-hidden">
        {webgl ? (
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            className="absolute inset-0 h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
          />
        ) : (
          <button
            type="button"
            onClick={() => openProject(active)}
            className="absolute top-1/2 left-1/2 aspect-[4/3] w-[78vw] -translate-x-1/2 -translate-y-1/2 overflow-hidden md:w-[36vw]"
          >
            {projects[active]?.images[0]?.url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={projects[active]!.images[0]!.url}
                alt={projects[active]!.images[0]!.alt}
                className="h-full w-full object-cover"
              />
            )}
          </button>
        )}

        {/* Name labels (left) */}
        <ul className="absolute top-1/2 left-5 z-10 hidden md:block">
          {projects.map((project, i) => (
            <li
              key={project.id}
              className="absolute top-0 left-0 -mt-[0.65em] whitespace-nowrap will-change-transform"
              style={labelStyle(i, "left")}
            >
              <button
                type="button"
                onClick={() => (i === active ? openProject(i) : goTo(i))}
                className={`relative pl-4 text-left ${i === active ? "text-white" : "text-white/70 hover:text-white"}`}
              >
                <svg
                  width="8"
                  height="10"
                  viewBox="0 0 8 10"
                  aria-hidden="true"
                  className="absolute top-1/2 left-0 -mt-[5px] transition-opacity duration-300"
                  style={{ opacity: i === active ? 1 : 0 }}
                >
                  <path d="M0 0 L8 5 L0 10 Z" fill="currentColor" />
                </svg>
                {project.title}
              </button>
            </li>
          ))}
        </ul>

        {/* Category labels (right) */}
        <ul className="absolute top-1/2 right-5 z-10 hidden md:block">
          {projects.map((project, i) => (
            <li
              key={project.id}
              className="absolute top-0 right-0 -mt-[0.65em] whitespace-nowrap will-change-transform"
              style={labelStyle(i, "right")}
            >
              <button
                type="button"
                onClick={() => (i === active ? openProject(i) : goTo(i))}
                className={`relative pr-4 text-right ${i === active ? "text-white" : "text-white/70 hover:text-white"}`}
              >
                {project.tags[0] ?? "Project"}
                <svg
                  width="8"
                  height="10"
                  viewBox="0 0 8 10"
                  aria-hidden="true"
                  className="absolute top-1/2 right-0 -mt-[5px] transition-opacity duration-300"
                  style={{ opacity: i === active ? 1 : 0 }}
                >
                  <path d="M8 0 L0 5 L8 10 Z" fill="currentColor" />
                </svg>
              </button>
            </li>
          ))}
        </ul>

        {/* Mobile caption */}
        <div className="pointer-events-none absolute bottom-16 left-0 z-10 flex w-full items-end justify-between px-4 md:hidden">
          <div>
            <p className="text-white">{projects[active]?.title}</p>
            <p className="text-white/50">{projects[active]?.tags[0]}</p>
          </div>
          <p className="text-white/50">
            {String(active + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </p>
        </div>
      </div>
    </section>
  );
}
