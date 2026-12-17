"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/types";
import { usePanel } from "./PanelContext";
import { playClick, unlockAudio } from "./clickSound";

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
uniform highp sampler2DArray u_tex;
uniform vec2 u_res;      // canvas size in px
uniform float u_pos;     // scroll position in cells
uniform float u_count;   // number of cells
uniform float u_colW;    // column width at center, px
uniform float u_flare;   // how much the column widens at the edges
out vec4 outColor;

float wrap(float v) { return v - u_count * floor(v / u_count); }

float g_lod; // mip level from continuous coords (avoids seams at cell edges)

vec3 sampleStrip(float u, float v, float bias) {
  float layer = floor(wrap(v));
  vec3 uvl = vec3(clamp(u, 0.0, 1.0), fract(v), layer);
  return textureLod(u_tex, uvl, max(g_lod + bias, 0.0)).rgb;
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
  float v = u_pos + 0.5 + dy / cellH * (1.0 - 0.12 * bend);
  float x = (p.x - cx) / halfW;                // -1 .. 1 inside the column
  float u = x * 0.5 + 0.5;
  vec2 texSize = vec2(textureSize(u_tex, 0).xy);
  vec2 st = vec2(u, v) * texSize;
  vec2 dx = dFdx(st);
  vec2 dy2 = dFdy(st);
  g_lod = 0.5 * log2(max(dot(dx, dx), dot(dy2, dy2)));

  // Chromatic aberration grows with the bend.
  float ca = 0.007 * bend;
  // Anti-aliased column edge: fade across ~1.5 device pixels.
  float aa = max(fwidth(x) * 1.5, 1e-4);
  float inside = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, abs(x));
  vec3 col;
  col.r = sampleStrip(u + ca * x, v + ca * 0.6 * sign(ny), 0.0).r;
  col.g = sampleStrip(u, v, 0.0).g;
  col.b = sampleStrip(u - ca * x, v - ca * 0.6 * sign(ny), 0.0).b;

  // Bent areas get a touch of blur and darkening.
  vec3 soft = sampleStrip(u, v, 3.5 * bend);
  col = mix(col, soft, 0.3 * bend);
  col *= 1.0 - 0.2 * bend;

  // Glow outside the column edges, from a heavily blurred sample.
  float d = max(abs(x) - 1.0, 0.0) * halfW;    // px beyond the edge
  vec3 glowCol = sampleStrip(clamp(u, 0.0, 1.0), v, 7.0);
  float glow = exp(-d / (8.0 + 28.0 * bend)) * (0.08 + 0.45 * bend);
  vec3 outside = glowCol * glow * vec3(1.05, 0.95, 1.1);

  vec3 color = mix(outside, col, inside);
  outColor = vec4(color, 1.0);
}`;

function proxied(url: string) {
  return `/_next/image?url=${encodeURIComponent(url)}&w=3840&q=95`;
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
  if (url.startsWith("/")) return loadImage(url, false).catch(() => null);
  // Prefer the untouched original; if its host blocks cross-origin reads,
  // fall back to a full-size, high-quality copy from the image optimizer.
  try {
    return await loadImage(url, true);
  } catch {
    try {
      return await loadImage(proxied(url), false);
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
  const { panel } = usePanel();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const target = useRef(0); // unbounded: the wheel loops forever
  const posRef = useRef(0);
  const [pos, setPos] = useState(0);
  const [webgl, setWebgl] = useState(true);
  const count = projects.length;
  const active = panel === "home";

  // Ease toward the target and tick once per project passed.
  useEffect(() => {
    let raf = 0;
    let lastIndex = Math.round(posRef.current);
    const tick = () => {
      const cur = posRef.current;
      let next = cur + (target.current - cur) * 0.14;
      if (Math.abs(target.current - next) < 0.0005) next = target.current;
      posRef.current = next;
      const index = Math.round(next);
      if (index !== lastIndex) {
        lastIndex = index;
        playClick();
      }
      setPos((prev) => (Math.abs(prev - next) > 0.0005 ? next : prev));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Input: one wheel notch / arrow key / swipe = one project.
  useEffect(() => {
    if (!active || count === 0) return;
    const modalOpen = () => new URLSearchParams(window.location.search).has("project");
    const step = (dir: number) => {
      // Never let the target run more than one project ahead of the view.
      const base = Math.round(posRef.current);
      target.current = Math.max(base - 2, Math.min(base + 2, Math.round(target.current) + dir));
    };

    let acc = 0;
    let lockUntil = 0;
    const onWheel = (e: WheelEvent) => {
      if (modalOpen()) return;
      e.preventDefault();
      const now = performance.now();
      if (now < lockUntil) return;
      acc += e.deltaY;
      if (Math.abs(acc) >= 30) {
        step(Math.sign(acc));
        acc = 0;
        lockUntil = now + 180; // absorbs trackpad inertia
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (modalOpen()) return;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") step(1);
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") step(-1);
    };
    let touchY: number | null = null;
    const onTouchStart = (e: TouchEvent) => {
      unlockAudio();
      touchY = e.touches[0]?.clientY ?? null;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touchY === null || modalOpen()) return;
      const y = e.touches[0]!.clientY;
      if (Math.abs(y - touchY) > 45) {
        step(y < touchY ? 1 : -1);
        touchY = y;
      }
    };
    const unlock = () => unlockAudio();
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("pointerdown", unlock);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("pointerdown", unlock);
    };
  }, [active, count]);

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

    // One texture layer per project, sized to the column's real pixel width
    // so covers are drawn at (or above) screen resolution.
    const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    const dpr0 = Math.min(window.devicePixelRatio || 1, 2);
    const vw = window.innerWidth;
    const colPx = (vw < 768 ? vw * 0.78 : Math.min(vw * 0.36, 720)) * dpr0;
    const cellW = Math.min(maxTex, 2048, Math.max(1024, Math.ceil(colPx * 1.15)));
    const cellH = Math.round(cellW * CELL_ASPECT);
    const cell = document.createElement("canvas");
    cell.width = cellW;
    cell.height = cellH;
    const ctx = cell.getContext("2d")!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const levels = Math.floor(Math.log2(Math.max(cellW, cellH))) + 1;
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, gl.RGBA8, cellW, cellH, count);

    const putLayer = (i: number) => {
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, cellW, cellH, 1, gl.RGBA, gl.UNSIGNED_BYTE, cell);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    };
    ctx.fillStyle = "#111";
    for (let i = 0; i < count; i++) {
      ctx.fillRect(0, 0, cellW, cellH);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, cellW, cellH, 1, gl.RGBA, gl.UNSIGNED_BYTE, cell);
    }
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);

    let disposed = false;
    projects.forEach(async (project, i) => {
      const img = await loadProjectImage(project.images[0]?.url);
      if (disposed) return;
      ctx.fillStyle = "#111";
      ctx.fillRect(0, 0, cellW, cellH);
      if (img) {
        // object-fit: cover
        const scale = Math.max(cellW / img.naturalWidth, cellH / img.naturalHeight);
        const w = img.naturalWidth * scale;
        const h = img.naturalHeight * scale;
        ctx.drawImage(img, (cellW - w) / 2, (cellH - h) / 2, w, h);
      } else {
        ctx.fillStyle = "rgba(255,255,255,0.3)";
        ctx.font = `${Math.round(cellW / 28)}px monospace`;
        ctx.textAlign = "center";
        ctx.fillText(project.title.toUpperCase(), cellW / 2, cellH / 2);
      }
      putLayer(i);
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
      gl.uniform1f(uFlare, w < 768 ? 0.15 : 0.55);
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
  }, [projects, count, active]);

  // Mouse drag steps through projects (touch swipes are handled on window).
  // Only a short tap that barely moved opens the centered project, so a swipe
  // on the phone never opens one by accident.
  const drag = useRef<{ x0: number; y0: number; y: number; acc: number; moved: boolean; t: number } | null>(null);
  function onPointerDown(e: React.PointerEvent) {
    unlockAudio();
    drag.current = { x0: e.clientX, y0: e.clientY, y: e.clientY, acc: 0, moved: false, t: Date.now() };
    if (e.pointerType === "mouse") (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;
    if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > (e.pointerType === "mouse" ? 4 : 10)) d.moved = true;
    if (e.pointerType !== "mouse") return;
    const dy = e.clientY - d.y;
    d.y = e.clientY;
    d.acc += dy;
    if (Math.abs(d.acc) > 90) {
      target.current = Math.round(target.current) + (d.acc < 0 ? 1 : -1);
      d.acc = 0;
    }
  }
  function onPointerUp(e: React.PointerEvent) {
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved) return;
    if (e.pointerType !== "mouse" && Date.now() - d.t > 450) return; // long press, not a tap
    if (Math.abs(target.current - pos) > 0.15) return; // still settling after a swipe
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    const fromCenter = e.clientY - (rect.top + rect.height / 2);
    if (Math.abs(fromCenter) < rect.height * 0.22) openProject(current);
    else target.current = Math.round(target.current) + (fromCenter > 0 ? 1 : -1);
  }
  function onPointerCancel() {
    drag.current = null;
  }

  const mod = (n: number) => ((n % count) + count) % count;
  const current = count > 0 ? mod(Math.round(pos)) : 0;

  function openProject(i: number) {
    const p = projects[i];
    if (p) router.push(`?project=${p.slug}`, { scroll: false });
  }

  function goTo(index: number) {
    // Shortest way around the loop.
    let delta = index - current;
    if (delta > count / 2) delta -= count;
    if (delta < -count / 2) delta += count;
    target.current = Math.round(target.current) + delta;
  }

  function labelStyle(i: number, side: "left" | "right") {
    let d = i - mod(pos) ;
    if (d > count / 2) d -= count;
    if (d < -count / 2) d += count;
    const a = Math.abs(d);
    const indent = Math.max(0, LABEL_WINDOW - a) * 7; // arc: center sits furthest in
    const opacity = a > LABEL_WINDOW + 0.5 ? 0 : Math.max(0.25, 1 - a * 0.25);
    return {
      transform: `translate(${side === "left" ? indent : -indent}px, ${d * LABEL_GAP}px)`,
      opacity,
      pointerEvents: (a > LABEL_WINDOW ? "none" : "auto") as React.CSSProperties["pointerEvents"],
    };
  }

  if (!active) return null;

  return (
    <section id="home" aria-label="Projects" className="fixed inset-0 h-[100dvh] overflow-hidden">
        {webgl ? (
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            className="absolute inset-0 h-full w-full cursor-grab touch-none active:cursor-grabbing"
          />
        ) : (
          <button
            type="button"
            onClick={() => openProject(current)}
            className="absolute top-1/2 left-1/2 aspect-[4/3] w-[78vw] -translate-x-1/2 -translate-y-1/2 overflow-hidden md:w-[36vw]"
          >
            {projects[current]?.images[0]?.url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={projects[current]!.images[0]!.url}
                alt={projects[current]!.images[0]!.alt}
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
                onClick={() => (i === current ? openProject(i) : goTo(i))}
                className={`relative pl-4 text-left ${i === current ? "text-white" : "text-white/70 hover:text-white"}`}
              >
                <svg
                  width="8"
                  height="10"
                  viewBox="0 0 8 10"
                  aria-hidden="true"
                  className="absolute top-1/2 left-0 -mt-[5px] transition-opacity duration-300"
                  style={{ opacity: i === current ? 1 : 0 }}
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
                onClick={() => (i === current ? openProject(i) : goTo(i))}
                className={`relative pr-4 text-right ${i === current ? "text-white" : "text-white/70 hover:text-white"}`}
              >
                {project.tags[0] ?? "Project"}
                <svg
                  width="8"
                  height="10"
                  viewBox="0 0 8 10"
                  aria-hidden="true"
                  className="absolute top-1/2 right-0 -mt-[5px] transition-opacity duration-300"
                  style={{ opacity: i === current ? 1 : 0 }}
                >
                  <path d="M8 0 L0 5 L8 10 Z" fill="currentColor" />
                </svg>
              </button>
            </li>
          ))}
        </ul>

        {/* Mobile caption: sits on a dark fade so it stays readable over any render */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[46%] bg-[linear-gradient(to_top,#000_0%,#000_30%,rgba(0,0,0,0.75)_60%,transparent)] md:hidden" />
        <div className="absolute inset-x-0 bottom-14 z-10 px-4 md:hidden">
          <div className="flex items-center gap-[3px]" aria-hidden="true">
            {projects.map((p, i) => (
              <span
                key={p.id}
                className={`h-[2px] flex-1 rounded-full transition-colors duration-300 ${
                  i === current ? "bg-white" : "bg-white/20"
                }`}
              />
            ))}
          </div>
          <div className="mt-4 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-white/50">
                {String(current + 1).padStart(2, "0")} / {String(count).padStart(2, "0")} · {projects[current]?.tags[0]}
              </p>
              <p className="mt-1.5 line-clamp-2 text-[19px] leading-tight tracking-[-0.02em] text-white">
                {projects[current]?.title}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openProject(current)}
              className="shrink-0 rounded-[2px] bg-white px-3 py-2 text-[#111] uppercase"
            >
              Open ↗
            </button>
          </div>
        </div>
    </section>
  );
}
