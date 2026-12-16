"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/types";

const MAX_IMAGES = 48;

const VERT = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

// Same curved column as the home carousel, but for one project's images in a
// single continuous strip (no loop). Each image keeps its own proportions:
// u_offsets holds the cumulative top of each image in column-width units.
const FRAG = `#version 300 es
precision highp float;
uniform highp sampler2DArray u_tex;
uniform vec2 u_res;
uniform float u_pos;     // strip position at the viewport center, in column widths
uniform float u_colW;    // column width at center, px
uniform float u_flare;
uniform int u_count;
uniform float u_offsets[${MAX_IMAGES + 1}];
out vec4 outColor;

float g_lod;

vec3 sampleStrip(float u, float v, float bias) {
  if (v < 0.0 || v >= u_offsets[u_count]) return vec3(0.0);
  int layer = 0;
  for (int i = 0; i < ${MAX_IMAGES}; i++) {
    if (i >= u_count) break;
    if (v >= u_offsets[i]) layer = i;
  }
  float top = u_offsets[layer];
  float h = u_offsets[layer + 1] - top;
  vec3 uvl = vec3(clamp(u, 0.0, 1.0), clamp((v - top) / h, 0.0, 1.0), float(layer));
  return textureLod(u_tex, uvl, max(g_lod + bias, 0.0)).rgb;
}

void main() {
  vec2 p = gl_FragCoord.xy;
  p.y = u_res.y - p.y;
  float cx = u_res.x * 0.5;
  float cy = u_res.y * 0.5;
  float ny = (p.y - cy) / cy;
  float a = abs(ny);
  // Flat column: no bending, RGB split or blur inside projects, so every
  // image reads exactly as shot. (u_flare is kept for parity with the home.)
  float bend = 0.0 * a * u_flare;
  float halfW = u_colW * 0.5 * (1.0 + u_flare * bend);

  float dy = p.y - cy;
  float v = u_pos + dy / u_colW * (1.0 - 0.12 * bend);
  float x = (p.x - cx) / halfW;
  float u = x * 0.5 + 0.5;

  vec2 texSize = vec2(textureSize(u_tex, 0).xy);
  vec2 st = vec2(u * texSize.x, v * texSize.x);
  vec2 ddx = dFdx(st);
  vec2 ddy = dFdy(st);
  g_lod = 0.5 * log2(max(dot(ddx, ddx), dot(ddy, ddy)));

  float ca = 0.007 * bend;
  float aa = max(fwidth(x) * 1.5, 1e-4);
  float inside = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, abs(x));
  vec3 col;
  col.r = sampleStrip(u + ca * x, v + ca * 0.6 * sign(ny), 0.0).r;
  col.g = sampleStrip(u, v, 0.0).g;
  col.b = sampleStrip(u - ca * x, v - ca * 0.6 * sign(ny), 0.0).b;

  vec3 soft = sampleStrip(u, v, 3.5 * bend);
  col = mix(col, soft, 0.3 * bend);
  col *= 1.0 - 0.2 * bend;

  float d = max(abs(x) - 1.0, 0.0) * halfW;
  vec3 glowCol = sampleStrip(clamp(u, 0.0, 1.0), v, 7.0);
  float glow = exp(-d / (8.0 + 28.0 * bend)) * (0.08 + 0.45 * bend);
  vec3 outside = glowCol * glow * vec3(1.05, 0.95, 1.1);

  // Column only exists where there is strip content.
  float hasStrip = step(0.0, v) * step(v, u_offsets[u_count]);
  outColor = vec4(mix(outside, col, inside * hasStrip), 1.0);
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

async function loadAny(url: string) {
  if (!url) return null;
  if (url.startsWith("/")) return loadImage(url, false).catch(() => null);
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

function columnWidth(vw: number) {
  return vw < 768 ? vw * 0.86 : Math.min(vw * 0.4, 760);
}

// First image centered at the start, last image centered at the end.
function boundsOf(o: number[]) {
  const n = o.length - 1;
  if (n < 1) return [0, 0] as const;
  return [(o[1]! - o[0]!) / 2, o[n]! - (o[n]! - o[n - 1]!) / 2] as const;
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

export function ProjectGallery({ projects }: { projects: Project[] }) {
  const searchParams = useSearchParams();
  const slug = searchParams.get("project");
  const project = projects.find((p) => p.slug === slug) ?? null;

  if (!project) return null;
  return <Gallery key={project.slug} project={project} onClose={() => window.history.pushState(null, "", window.location.pathname + window.location.hash)} />;
}

function Gallery({ project, onClose }: { project: Project; onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offsetsRef = useRef<number[]>([0]);
  const pos = useRef(0);
  const target = useRef(0);
  const [ready, setReady] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const [progress, setProgress] = useState({ index: 0, total: 0 });
  const images = project.images.filter((im) => im.url).slice(0, MAX_IMAGES);

  // Lock page scroll and close on Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Escape also stops in-flight loads in some browsers; close after it.
      e.preventDefault();
      window.setTimeout(onClose, 0);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const clampTarget = () => {
    const [lo, hi] = boundsOf(offsetsRef.current);
    target.current = Math.min(Math.max(target.current, lo), hi);
  };

  // Input: continuous scroll in column-width units.
  useEffect(() => {
    const clampTarget = () => {
      const [lo, hi] = boundsOf(offsetsRef.current);
      target.current = Math.min(Math.max(target.current, lo), hi);
    };
    const colPx = () => columnWidth(window.innerWidth);
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const px = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      target.current += px / colPx();
      clampTarget();
    };
    const onKey = (e: KeyboardEvent) => {
      const step = (window.innerHeight * 0.6) / colPx();
      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") target.current += step;
      if (e.key === "ArrowUp" || e.key === "PageUp") target.current -= step;
      clampTarget();
    };
    let touchY: number | null = null;
    const onTouchStart = (e: TouchEvent) => (touchY = e.touches[0]?.clientY ?? null);
    const onTouchMove = (e: TouchEvent) => {
      if (touchY === null) return;
      const y = e.touches[0]!.clientY;
      target.current += ((touchY - y) * 1.4) / colPx();
      touchY = y;
      clampTarget();
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, []);

  // Renderer.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", { antialias: false });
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
    const uColW = gl.getUniformLocation(program, "u_colW");
    const uFlare = gl.getUniformLocation(program, "u_flare");
    const uCount = gl.getUniformLocation(program, "u_count");
    const uOffsets = gl.getUniformLocation(program, "u_offsets");

    let disposed = false;
    let tex: WebGLTexture | null = null;
    const count = Math.max(images.length, 1);

    (async () => {
      const loaded = await Promise.all(images.map((im) => loadAny(im.url)));
      if (disposed) return;
      // Layer size: wide enough for the column at device resolution; tall
      // enough for the tallest image so portraits keep their detail.
      const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const layerW = Math.min(maxTex, 2048, Math.max(1024, Math.ceil(columnWidth(window.innerWidth) * dpr * 1.1)));
      const ratios = loaded.map((img) => (img ? img.naturalHeight / img.naturalWidth : 0.75));
      if (ratios.length === 0) ratios.push(0.75);
      const layerH = Math.min(maxTex, Math.ceil(layerW * Math.min(Math.max(...ratios), 2)));

      const offsets = [0];
      for (const r of ratios) offsets.push(offsets[offsets.length - 1]! + r);
      offsetsRef.current = offsets;

      const cell = document.createElement("canvas");
      cell.width = layerW;
      cell.height = layerH;
      const ctx = cell.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";

      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const levels = Math.floor(Math.log2(Math.max(layerW, layerH))) + 1;
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, gl.RGBA8, layerW, layerH, count);
      for (let i = 0; i < count; i++) {
        const img = loaded[i];
        ctx.fillStyle = "#111";
        ctx.fillRect(0, 0, layerW, layerH);
        // Each image fills its whole layer; the shader restores its aspect.
        if (img) ctx.drawImage(img, 0, 0, layerW, layerH);
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, layerW, layerH, 1, gl.RGBA, gl.UNSIGNED_BYTE, cell);
      }
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);

      const padded = new Float32Array(MAX_IMAGES + 1);
      offsets.forEach((o, i) => (padded[i] = o));
      gl.uniform1fv(uOffsets, padded);
      gl.uniform1i(uCount, ratios.length);

      target.current = pos.current = boundsOf(offsets)[0];
      setReady(true);
    })();

    let raf = 0;
    let last = performance.now();
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      // Frame-rate independent easing: the same glide at 60, 120 or 144 Hz.
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (!tex) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      pos.current += (target.current - pos.current) * (1 - Math.exp(-dt * 7.5));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uPos, pos.current);
      gl.uniform1f(uColW, columnWidth(w) * dpr);
      gl.uniform1f(uFlare, w < 768 ? 0.15 : 0.55);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      const o = offsetsRef.current;
      let index = 0;
      for (let i = 0; i < o.length - 1; i++) if (pos.current >= o[i]!) index = i;
      setProgress((prev) =>
        prev.index === index && prev.total === o.length - 1 ? prev : { index, total: o.length - 1 }
      );
    };
    raf = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      if (tex) gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mouse drag scrolls too.
  const drag = useRef<number | null>(null);

  return (
    <div className="mono-fade-in fixed inset-0 z-50 bg-black">
      {webgl ? (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 h-full w-full cursor-grab touch-none active:cursor-grabbing"
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse") return;
            drag.current = e.clientY;
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (drag.current === null) return;
            target.current += (drag.current - e.clientY) / columnWidth(window.innerWidth);
            drag.current = e.clientY;
            clampTarget();
          }}
          onPointerUp={() => (drag.current = null)}
        />
      ) : (
        <div className="absolute inset-0 overflow-y-auto">
          <div className="mx-auto flex w-[86vw] flex-col md:w-[40vw]">
            {images.map((im, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={im.url} alt={im.alt} className="block w-full" />
            ))}
          </div>
        </div>
      )}

      {!ready && webgl && (
        <p className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white/50">Loading…</p>
      )}

      {/* Project info, to the side */}
      <aside className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black via-black/85 to-transparent px-4 pt-20 pb-16 md:inset-x-auto md:top-1/2 md:bottom-auto md:left-5 md:max-w-[min(26vw,340px)] md:-translate-y-1/2 md:bg-none md:p-0">
        <div className="pointer-events-auto">
          <div className="flex flex-wrap gap-2">
            {project.tags.map((tag) => (
              <span key={tag} className="rounded-[2px] border border-white/20 px-2 py-1 text-white/60">
                {tag}
              </span>
            ))}
          </div>
          <h2 className="mt-4 text-[20px] leading-[1.15] tracking-[-0.03em] sm:text-[24px]">{project.title}</h2>
          <p className="mt-3 hidden leading-relaxed text-white/55 normal-case md:block">{project.description}</p>
          {project.externalUrl && (
            <a
              href={project.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-block rounded-[2px] bg-[#efefef] px-3 py-2 text-[#111] transition hover:bg-white"
            >
              View on Behance ↗
            </a>
          )}
        </div>
      </aside>

      {/* Close + counter */}
      <button
        type="button"
        onClick={onClose}
        className="absolute top-5 right-5 z-10 flex items-center gap-2 rounded-[2px] bg-[#efefef] px-3 py-2 text-[#111] transition hover:bg-white"
      >
        Close <span aria-hidden="true">×</span>
      </button>
      <p className="absolute right-5 bottom-16 z-10 text-white/50 md:top-1/2 md:bottom-auto md:-translate-y-1/2">
        {String(progress.index + 1).padStart(2, "0")} / {String(Math.max(progress.total, 1)).padStart(2, "0")}
      </p>
    </div>
  );
}
