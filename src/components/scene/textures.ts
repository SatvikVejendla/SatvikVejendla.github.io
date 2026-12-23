import * as THREE from "three";
import {
  BRACKET,
  CHOKE,
  DIE,
  DIE_BLOCKS,
  DIE_D,
  DIE_W,
  DRMOS,
  FINGERS,
  HBM,
  MEM,
  MEM_N,
  MEM_X,
  MEM_Z,
  PCB,
  PORT,
  QFP,
  SUBSTRATE,
  memCentre,
  phaseX,
  type DieBlock,
  type Kind,
} from "@/lib/chip";
import { EDUCATION, EXPERIENCE, FAVORITES, PROJECTS } from "@/lib/data";
import type { Route } from "@/lib/routes";
import { ETCHINGS } from "./etchings";

/**
 * Procedural textures. Every surface is drawn here at load time; the
 * only image assets are the company and school logos. Each marked part is drawn twice from the same code: once as
 * the physical surface (albedo), once as a glow mask (white on black) that
 * the heat overlays sample, so a part lights up along its own markings.
 */

type Mode = "albedo" | "glow";
type Ctx = CanvasRenderingContext2D;

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(2, Math.round(w));
  c.height = Math.max(2, Math.round(h));
  // Drawn on the CPU: the GPU is busy compiling shaders, and would hold us up.
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  return { c, ctx };
}

/** Drawings still to be done, by the texture they belong to. */
const pending = new WeakMap<THREE.Texture, () => HTMLCanvasElement>();

/**
 * A texture whose drawing is put off until `paint`. Shaders only care that a
 * texture is there, so they can start compiling before anything is drawn.
 */
function finish(draw: () => HTMLCanvasElement, srgb = true) {
  const t = new THREE.Texture<HTMLCanvasElement>();
  pending.set(t, draw);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/** Do a texture's drawing, if it hasn't been done. */
export function paint(t: THREE.Texture) {
  const draw = pending.get(t);
  if (!draw) return;
  pending.delete(t);
  t.image = draw();
  t.needsUpdate = true;
}

/** Texture resolution multiplier; the low tier draws at half size. */
let Q = 1;

/* ------------------------------------------------------------------ *
 * Type. The page's own fonts, read from the CSS variables next/font sets,
 * so the markings on the parts match the type in the UI.
 * ------------------------------------------------------------------ */

const F = { display: "sans-serif", mono: "monospace" };
function readFonts() {
  const css = getComputedStyle(document.documentElement);
  F.display = css.getPropertyValue("--font-archivo").trim() || "sans-serif";
  F.mono = css.getPropertyValue("--font-plex-mono").trim() || "monospace";
}

function font(ctx: Ctx, weight: number, px: number, fam: "display" | "mono", wide = false) {
  ctx.font = `${weight} ${px}px ${F[fam]}`;
  try {
    ctx.fontStretch = wide ? "expanded" : "normal";
  } catch {}
}

/** Largest size, up to `max`, at which `text` fits in `w`. */
function fit(ctx: Ctx, text: string, w: number, max: number, weight: number, fam: "display" | "mono", wide = false) {
  let px = max;
  font(ctx, weight, px, fam, wide);
  const m = ctx.measureText(text).width;
  if (m > w) px = Math.floor(px * (w / m));
  font(ctx, weight, px, fam, wide);
  return px;
}

/* ------------------------------------------------------------------ *
 * Drawing primitives
 * ------------------------------------------------------------------ */

function hlines(ctx: Ctx, x: number, y: number, w: number, h: number, pitch: number) {
  ctx.beginPath();
  for (let yy = y + pitch / 2; yy < y + h; yy += pitch) {
    ctx.moveTo(x, yy);
    ctx.lineTo(x + w, yy);
  }
  ctx.stroke();
}

function vlines(ctx: Ctx, x: number, y: number, w: number, h: number, pitch: number) {
  ctx.beginPath();
  for (let xx = x + pitch / 2; xx < x + w; xx += pitch) {
    ctx.moveTo(xx, y);
    ctx.lineTo(xx, y + h);
  }
  ctx.stroke();
}

function cells(ctx: Ctx, x: number, y: number, w: number, h: number, r: () => number, ink: (a: number) => string, density = 1) {
  const pitch = 4;
  for (let yy = y; yy < y + h - 2; yy += pitch) {
    let xx = x + r() * 6;
    while (xx < x + w - 2) {
      const len = 2 + r() * 12;
      if (r() < 0.72 * density) {
        // Eight shades, so the browser can reuse its parsed colours.
        ctx.fillStyle = ink(0.05 + (Math.floor(r() * 8) / 8 + 0.06) * 0.16);
        ctx.fillRect(xx, yy, Math.min(len, x + w - xx), 2.2);
      }
      xx += len + 1 + r() * 3;
    }
  }
}

function frame(ctx: Ctx, x: number, y: number, w: number, h: number, stroke: string, lw = 1.5) {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.strokeRect(x + lw / 2, y + lw / 2, w - lw, h - lw);
}

function speckle(ctx: Ctx, x: number, y: number, w: number, h: number, n: number, a: number, r: () => number) {
  // A few shades, one after another: parsing a colour per dot costs more than
  // the dots do, and there are over a hundred thousand of them.
  const shades = 8;
  for (let k = 0; k < shades; k++) {
    ctx.fillStyle = `rgba(255,255,255,${((k + 0.5) / shades) * a})`;
    for (let i = k; i < n; i += shades) ctx.fillRect(x + r() * w, y + r() * h, 1.5, 1.5);
  }
}

/* ------------------------------------------------------------------ *
 * Die
 * ------------------------------------------------------------------ */

function drawGPC(ctx: Ctx, x: number, y: number, w: number, h: number, ink: (a: number) => string, r: () => number) {
  const g = 10 * Q;
  const cols = 2;
  const rows = 3;
  const smw = (w - g * (cols + 1)) / cols;
  const smh = (h - g * (rows + 1)) / rows;
  ctx.strokeStyle = ink(0.35);
  ctx.lineWidth = 1;
  vlines(ctx, x + w / 2 - 4, y + g, 8, h - 2 * g, 2.5);
  for (let c = 0; c < cols; c++) {
    for (let rr = 0; rr < rows; rr++) {
      const sx = x + g + c * (smw + g);
      const sy = y + g + rr * (smh + g);
      frame(ctx, sx, sy, smw, smh, ink(0.5), 1.2);
      const l1 = smh * 0.2;
      ctx.strokeStyle = ink(0.32);
      ctx.lineWidth = 1;
      hlines(ctx, sx + 6, sy + 6, smw - 12, l1 - 6, 3);
      const py = sy + l1 + 4;
      const ph = smh * 0.56;
      const pw = (smw - 18) / 2;
      const pph = (ph - 6) / 2;
      for (let q = 0; q < 4; q++) {
        const qx = sx + 6 + (q % 2) * (pw + 6);
        const qy = py + Math.floor(q / 2) * (pph + 6);
        frame(ctx, qx, qy, pw, pph, ink(0.28), 1);
        const tc = pw * 0.28;
        ctx.fillStyle = ink(0.22);
        ctx.fillRect(qx + pw - tc - 3, qy + 3, tc, pph - 6);
        const cw = (pw - tc - 10) / 4;
        const ch = (pph - 8) / 4;
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++) {
            ctx.fillStyle = ink(0.16 + r() * 0.2);
            ctx.fillRect(qx + 3 + i * cw + 1, qy + 4 + j * ch + 1, cw - 2.5, ch - 2.5);
          }
      }
      const ry = py + ph + 4;
      ctx.strokeStyle = ink(0.3);
      vlines(ctx, sx + 6, ry, smw - 12, sy + smh - ry - 6, 3);
    }
  }
}

function drawL2(ctx: Ctx, x: number, y: number, w: number, h: number, ink: (a: number) => string) {
  const cols = 8;
  const g = 6;
  const xbar = 22 * Q;
  const bw = (w - g * (cols + 1)) / cols;
  const bh = (h - xbar - g * 2) / 2;
  for (let row = 0; row < 2; row++) {
    for (let c = 0; c < cols; c++) {
      const bx = x + g + c * (bw + g);
      const by = y + g + row * (bh + xbar);
      frame(ctx, bx, by, bw, bh, ink(0.45), 1);
      ctx.strokeStyle = ink(0.3);
      ctx.lineWidth = 1;
      hlines(ctx, bx + 3, by + 3, bw / 2 - 7, bh - 6, 2.6);
      hlines(ctx, bx + bw / 2 + 4, by + 3, bw / 2 - 7, bh - 6, 2.6);
      ctx.fillStyle = ink(0.35);
      ctx.fillRect(bx + bw / 2 - 2.5, by + 3, 5, bh - 6);
    }
  }
  ctx.strokeStyle = ink(0.4);
  vlines(ctx, x + g, y + g + bh + 4, w - 2 * g, xbar - 8, 4);
}

function drawSched(ctx: Ctx, x: number, y: number, w: number, h: number, ink: (a: number) => string, r: () => number) {
  cells(ctx, x + 4, y + 4, w - 8, h - 8, r, ink, 0.6);
  const slot = (h - 20) / 3;
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = ink(0.3);
    ctx.fillRect(x + 8, y + 8 + i * (slot + 2), slot * 0.9, slot - 2);
  }
  const qx = x + 16 + slot;
  const qw = w - (qx - x) - 10;
  const n = 10;
  const sw = (qw - (n - 1) * 3) / n;
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < n; i++) frame(ctx, qx + i * (sw + 3), y + h * (0.24 + row * 0.3), sw, h * 0.22, ink(0.42), 1);
}

function drawIO(ctx: Ctx, x: number, y: number, w: number, h: number, ink: (a: number) => string) {
  const n = 14;
  const lh = (h - 12) / n;
  for (let i = 0; i < n; i++) {
    const ly = y + 6 + i * lh;
    frame(ctx, x + 6, ly + 2, w - lh - 14, lh - 4, ink(0.36), 1);
    ctx.fillStyle = ink(0.5);
    ctx.fillRect(x + w - lh - 4, ly + 3, lh - 6, lh - 6);
  }
}

function drawReg(ctx: Ctx, x: number, y: number, w: number, h: number, ink: (a: number) => string, r: () => number) {
  const p = 7 * Q;
  for (let yy = y + 6; yy < y + h - 8; yy += p)
    for (let xx = x + 6; xx < x + w - 8; xx += p) {
      ctx.fillStyle = ink(0.14 + r() * 0.3);
      ctx.fillRect(xx, yy, p - 2.5, p - 2.5);
    }
}

function paintDie(mode: Mode) {
  const W = Math.round(2048 * Q);
  const S = W / DIE_W;
  const H = Math.round(DIE_D * S);
  const { c, ctx } = canvas(W, H);
  const r = rng(7);
  const light = mode === "albedo" ? "205,212,226" : "255,255,255";
  const ink = (a: number) => `rgba(${light},${Math.min(1, a * (mode === "glow" ? 2.2 : 1.5))})`;

  ctx.fillStyle = mode === "albedo" ? "#0d0e12" : "#000";
  ctx.fillRect(0, 0, W, H);
  if (mode === "albedo") {
    cells(ctx, 0, 0, W, H, r, (a) => `rgba(${light},${a * 0.6})`);
    frame(ctx, 8, 8, W - 16, H - 16, `rgba(${light},0.4)`, 3);
    frame(ctx, 18, 18, W - 36, H - 36, `rgba(${light},0.2)`, 1.5);
  }

  const base: Record<string, string> = { gpc: "#101116", l2: "#16171c", sched: "#121318", io: "#131418", reg: "#15161b" };
  for (const b of DIE_BLOCKS as DieBlock[]) {
    const x = (b.x0 - DIE.x0) * S;
    const y = (b.z0 - DIE.z0) * S;
    const w = (b.x1 - b.x0) * S;
    const h = (b.z1 - b.z0) * S;
    // Only the GPCs carry heat, so only they are drawn into the glow mask.
    if (mode === "glow" && b.pattern !== "gpc") continue;
    ctx.fillStyle = mode === "albedo" ? base[b.pattern] : "rgba(255,255,255,0.06)";
    ctx.fillRect(x, y, w, h);
    if (b.pattern === "gpc") drawGPC(ctx, x, y, w, h, ink, r);
    if (b.pattern === "l2") drawL2(ctx, x, y, w, h, ink);
    if (b.pattern === "sched") drawSched(ctx, x, y, w, h, ink, r);
    if (b.pattern === "io") drawIO(ctx, x, y, w, h, ink);
    if (b.pattern === "reg") drawReg(ctx, x, y, w, h, ink, r);
    frame(ctx, x, y, w, h, ink(0.6), 2);
    if (mode === "albedo") {
      font(ctx, 600, 15 * Q, "mono");
      ctx.fillStyle = `rgba(${light},0.5)`;
      ctx.fillText(b.label, x + 8 * Q, y + h - 8 * Q);
    }
  }
  if (mode === "albedo") {
    font(ctx, 600, 22 * Q, "mono");
    ctx.fillStyle = `rgba(${light},0.42)`;
    ctx.fillText("SV26-A1  ·  REV A1  ·  © 2026 S.VEJENDLA", 34 * Q, H - 30 * Q);
  }
  return c;
}

/* ------------------------------------------------------------------ *
 * HBM (decoration inside the package now)
 * ------------------------------------------------------------------ */

function paintHbmTop() {
  const W = Math.round(512 * Q);
  const H = Math.round((HBM.d / HBM.w) * W);
  const { c, ctx } = canvas(W, H);
  const ink = (a: number) => `rgba(190,196,210,${a})`;
  ctx.fillStyle = "#121317";
  ctx.fillRect(0, 0, W, H);
  const m = 0.18 * (W / HBM.w);
  const gap = 0.12 * (W / HBM.w);
  const w = (W - 2 * m - gap) / 2;
  const h = (H - 2 * m - gap) / 2;
  for (let ch = 0; ch < 4; ch++) {
    const x0 = m + (ch % 2) * (w + gap);
    const y0 = m + Math.floor(ch / 2) * (h + gap);
    frame(ctx, x0, y0, w, h, ink(0.5), 2);
    const g = 5;
    const bw = (w - g * 4) / 3;
    const bh = (h - g * 5) / 4;
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 4; j++) {
        const bx = x0 + g + i * (bw + g);
        const by = y0 + g + j * (bh + g);
        frame(ctx, bx, by, bw, bh, ink(0.35), 1);
        ctx.strokeStyle = ink(0.22);
        ctx.lineWidth = 1;
        hlines(ctx, bx + 3, by + 3, bw - 6, bh - 6, 3);
      }
  }
  return c;
}

function paintHbmSide() {
  const { c, ctx } = canvas(64, 256);
  ctx.fillStyle = "#1b1c21";
  ctx.fillRect(0, 0, 64, 256);
  const layers = 9;
  const lh = 256 / layers;
  for (let i = 0; i < layers; i++) {
    ctx.fillStyle = i === layers - 1 ? "#2a2c33" : i % 2 ? "#202228" : "#24262c";
    ctx.fillRect(0, i * lh, 64, lh - 3);
    ctx.fillStyle = "#08080a";
    ctx.fillRect(0, i * lh + lh - 3, 64, 3);
  }
  return c;
}

/* ------------------------------------------------------------------ *
 * Marked parts, drawn into atlases: one cell per part.
 * ------------------------------------------------------------------ */

const LAYOUT: Record<Exclude<Kind, "gpc" | "edge">, { n: number; cols: number; cw: number; ch: number }> = {
  choke: { n: 7, cols: 4, cw: 512, ch: 512 },
  mem: { n: MEM_N, cols: 4, cw: 512, ch: Math.round((512 * MEM.d) / MEM.w) },
  qfp: { n: 2, cols: 2, cw: 512, ch: 512 },
  port: { n: 4, cols: 4, cw: 512, ch: Math.round((512 * PORT.h) / PORT.w) },
};

/** UV rectangle [u0, u1, vBottom, vTop] of part `i`'s cell in its atlas. */
export function atlasUV(kind: keyof typeof LAYOUT, i: number): [number, number, number, number] {
  const L = LAYOUT[kind];
  const rows = Math.ceil(L.n / L.cols);
  const c = i % L.cols;
  const r = Math.floor(i / L.cols);
  return [c / L.cols, (c + 1) / L.cols, 1 - (r + 1) / rows, 1 - r / rows];
}

/** Remap a plane's UVs onto a sub-rectangle of its texture. */
export function uvRect(geo: THREE.BufferGeometry, [u0, u1, v0, v1]: [number, number, number, number]) {
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  uv.needsUpdate = true;
  return geo;
}

type Painter = (ctx: Ctx, w: number, h: number, i: number, mode: Mode, r: () => number) => void;

function atlas(kind: keyof typeof LAYOUT, mode: Mode, paint: Painter) {
  const L = LAYOUT[kind];
  const rows = Math.ceil(L.n / L.cols);
  const cw = L.cw * Q;
  const ch = L.ch * Q;
  const { c, ctx } = canvas(cw * L.cols, ch * rows);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, c.width, c.height);
  const r = rng(kind.length * 31 + (mode === "glow" ? 1 : 0));
  for (let i = 0; i < L.n; i++) {
    ctx.save();
    ctx.translate((i % L.cols) * cw, Math.floor(i / L.cols) * ch);
    ctx.beginPath();
    ctx.rect(0, 0, cw, ch);
    ctx.clip();
    ctx.scale(Q, Q);
    paint(ctx, L.cw, L.ch, i, mode, r);
    ctx.restore();
  }
  return c;
}

const SILK = "rgba(222,224,228,0.8)";
const SILK_DIM = "rgba(222,224,228,0.46)";
const ink = (mode: Mode, a = 1) => (mode === "glow" ? `rgba(255,255,255,${a})` : a >= 0.9 ? SILK : SILK_DIM);

/** Power-stage choke: a ferrite block, marked with the role it stands for. */
const paintChoke: Painter = (ctx, w, h, i, mode, r) => {
  const j = EXPERIENCE[i];
  if (mode === "albedo") {
    ctx.fillStyle = "#1d1e22";
    ctx.fillRect(0, 0, w, h);
    speckle(ctx, 0, 0, w, h, 2400, 0.05, r);
    ctx.fillStyle = "#24262b";
    ctx.fillRect(26, 26, w - 52, h - 52);
    frame(ctx, 26, 26, w - 52, h - 52, "rgba(255,255,255,0.05)", 2);
  } else {
    frame(ctx, 26, 26, w - 52, h - 52, "rgba(255,255,255,0.55)", 3);
  }
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = ink(mode, 0.5);
  font(ctx, 500, 26, "mono");
  ctx.textAlign = "left";
  ctx.fillText("R22", 54, 84);
  ctx.textAlign = "right";
  ctx.fillText("70A", w - 54, 84);

  ctx.textAlign = "center";
  ctx.fillStyle = ink(mode, 1);
  const name = j.short.toUpperCase();
  const lines = name.length > 9 && name.includes(" ") ? name.split(" ") : [name];
  const px = Math.min(...lines.map((l) => fit(ctx, l, w - 120, lines.length > 1 ? 74 : 96, 800, "display", true)));
  font(ctx, 800, px, "display", true);
  const top = h / 2 - ((lines.length - 1) * px * 1.02) / 2 + px * 0.34;
  lines.forEach((l, k) => ctx.fillText(l, w / 2, top + k * px * 1.02));

  ctx.fillStyle = ink(mode, 0.5);
  font(ctx, 500, 28, "mono");
  ctx.fillText(`${j.start} — ${j.end}`.toUpperCase(), w / 2, h - 108);
  font(ctx, 500, 20, "mono");
  ctx.fillText((j.team ?? j.role).toUpperCase().slice(0, 26), w / 2, h - 70);
};

/**
 * Breaks a name into the lines that let it be set largest inside a box. An
 * extra line has to earn its place, so near-ties go to the fewer.
 */
function stack(ctx: CanvasRenderingContext2D, name: string, maxW: number, maxH: number, max: number) {
  // A hyphen is a place to break too.
  const words = name.split(/(?<=-)| /);
  let best = { lines: [name], px: 0, score: 0 };
  for (let cut = 0; cut < 1 << (words.length - 1); cut++) {
    const lines = [words[0]];
    for (let k = 1; k < words.length; k++) {
      if (cut & (1 << (k - 1))) lines.push(words[k]);
      else lines[lines.length - 1] += (words[k - 1].endsWith("-") ? "" : " ") + words[k];
    }
    const px = Math.min(maxH / lines.length, ...lines.map((l) => fit(ctx, l, maxW, max, 800, "display", true)));
    const score = px * 0.92 ** lines.length;
    if (score > best.score) best = { lines, px, score };
  }
  return best;
}

/** Memory chip: black epoxy, laser-marked with the project it holds over a drawing of what it is. */
const paintMem: Painter = (ctx, w, h, i, mode, r) => {
  const p = PROJECTS[i];
  if (mode === "albedo") {
    ctx.fillStyle = "#121316";
    ctx.fillRect(0, 0, w, h);
    speckle(ctx, 0, 0, w, h, 1800, 0.045, r);
    // Pin-1 dimple.
    ctx.fillStyle = "#0b0b0d";
    ctx.beginPath();
    ctx.arc(34, h - 34, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    frame(ctx, 10, 10, w - 20, h - 20, "rgba(255,255,255,0.4)", 3);
  }
  // The name as big as it goes, broken wherever that helps most.
  const { lines, px } = stack(ctx, p.name.toUpperCase(), w - 60, h - 128, 88);

  const art = ETCHINGS[p.id];
  if (art) {
    ctx.save();
    ctx.lineCap = ctx.lineJoin = "round";
    if (!art.beside) {
      // In the middle of what's left between the name and the date, as big as fits.
      const [x0, y0, x1, y1] = art.box;
      const top = 34 + px * (0.74 + lines.length - 1) + 24;
      const bottom = h - 32 - 26 - 22;
      const k = Math.min(1.2, (w - 90) / (x1 - x0), (bottom - top) / (y1 - y0));
      ctx.translate(w / 2, (top + bottom) / 2);
      ctx.scale(k, k);
      ctx.translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
    }
    const strength = mode === "glow" ? 0.5 : 0.3;
    art.draw(ctx, (a) => `rgba(${mode === "glow" ? "255,255,255" : "222,224,228"},${a * strength})`);
    ctx.restore();
  }

  // The words are cut clear of the drawing, so they read wherever it runs.
  const word = (t: string, x: number, y: number, gap: number) => {
    ctx.lineJoin = "round";
    ctx.lineWidth = gap;
    ctx.strokeStyle = mode === "glow" ? "#000" : "#121316";
    ctx.strokeText(t, x, y);
    ctx.fillText(t, x, y);
  };
  ctx.textAlign = "left";
  ctx.fillStyle = ink(mode, 1);
  font(ctx, 800, px, "display", true);
  lines.forEach((l, k) => word(l, 30, 34 + px * 0.74 + k * px, 22));

  ctx.fillStyle = ink(mode, 0.95);
  const d = p.date.split(" ");
  const meta = `${p.category} · ${d[0].slice(0, 3).toUpperCase()} ${d[1] ?? ""}`;
  fit(ctx, meta, w - 100, 36, 600, "mono");
  ctx.textAlign = "right";
  word(meta, w - 30, h - 32, 16);
};

/** Boot ROM: a QFP marked with the degree and its dates, under the school's logo (a tile of its own, see `Marks`). */
const paintQfp: Painter = (ctx, w, h, i, mode, r) => {
  const d = EDUCATION[i];
  if (mode === "albedo") {
    ctx.fillStyle = "#141518";
    ctx.fillRect(0, 0, w, h);
    speckle(ctx, 0, 0, w, h, 2200, 0.045, r);
    ctx.fillStyle = "#0b0b0d";
    ctx.beginPath();
    ctx.arc(44, h - 44, 14, 0, Math.PI * 2);
    ctx.fill();
  } else {
    frame(ctx, 10, 10, w - 20, h - 20, "rgba(255,255,255,0.45)", 3);
  }
  ctx.textAlign = "center";
  ctx.fillStyle = ink(mode, 1);
  // "Master's in" goes on a line of its own: all on one would be too small to read.
  const deg = d.degree.toUpperCase().replace(" IN ", " IN\n").split("\n");
  deg.forEach((l, k) => {
    fit(ctx, l, w - 64, 40, 700, "mono");
    ctx.fillText(l, w / 2, (deg.length > 1 ? 410 : 402) - (deg.length - 1 - k) * 42);
  });
  ctx.fillStyle = ink(mode, 0.72);
  fit(ctx, d.span.toUpperCase(), w - 64, 34, 600, "mono");
  ctx.fillText(d.span.replace("Present", "Now").toUpperCase(), w / 2, deg.length > 1 ? 460 : 456);
};

/** The mouth of a display port (three DisplayPorts and an HDMI), marked with the kind of favourite it carries. */
const paintPort: Painter = (ctx, w, h, i, mode) => {
  const m = 26;
  const x0 = m;
  const y0 = m;
  const x1 = w - m;
  const y1 = h - m;
  const shape = () => {
    ctx.beginPath();
    if (i < 3) {
      // DisplayPort: one corner chamfered.
      const k = (y1 - y0) * 0.36;
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y0);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x0 + k, y1);
      ctx.lineTo(x0, y1 - k);
    } else {
      // HDMI: a trapezoid.
      const k = (y1 - y0) * 0.38;
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y0);
      ctx.lineTo(x1 - k, y1);
      ctx.lineTo(x0 + k, y1);
    }
    ctx.closePath();
  };
  // The contacts sit high in the mouth, leaving the room below for the mark.
  const pins = y0 + (y1 - y0) * 0.17;
  const mark = (fill: string) => {
    const word = FAVORITES[i].label;
    const px = fit(ctx, word, x1 - x0 - 150, 78, 800, "display", true);
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = fill;
    ctx.fillText(word, w / 2, y0 + (y1 - y0) * 0.62 + px * 0.35);
  };
  if (mode === "albedo") {
    ctx.fillStyle = "#8d9199";
    ctx.fillRect(0, 0, w, h);
    shape();
    ctx.fillStyle = "#040405";
    ctx.fill();
    ctx.strokeStyle = "#c3c7ce";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = "#1c1d22";
    ctx.fillRect(x0 + 40, pins, x1 - x0 - 80, 20);
    ctx.fillStyle = "#c9a55c";
    for (let x = x0 + 48; x < x1 - 48; x += 18) ctx.fillRect(x, pins, 8, 10);
    mark("#f2efe9");
  } else {
    shape();
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.fill();
    ctx.fillStyle = "#fff";
    for (let x = x0 + 48; x < x1 - 48; x += 18) ctx.fillRect(x, pins, 8, 10);
    mark("#fff");
  }
};

/** Glow mask for the edge connector: every finger, lit. */
function paintEdgeGlow() {
  const fw = FINGERS.x1 - FINGERS.x0;
  const fd = FINGERS.z1 - FINGERS.z0;
  const W = Math.round(2048 * Q);
  const H = Math.round((fd / fw) * W);
  const s = W / fw;
  const { c, ctx } = canvas(W, H);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#fff";
  for (let x = FINGERS.x0; x <= FINGERS.x1 + 1e-6; x += FINGERS.pitch) {
    if (x > FINGERS.notch[0] && x < FINGERS.notch[1]) continue;
    ctx.fillRect((x - FINGERS.x0 - FINGERS.w / 2) * s, 0, FINGERS.w * s, H);
  }
  return c;
}

/** Soft spot of heat bleeding into the board around a hot part. */
function paintHalo() {
  const { c, ctx } = canvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.4)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return c;
}

/* ------------------------------------------------------------------ *
 * Substrate, bracket & board
 * ------------------------------------------------------------------ */

function paintSubstrate() {
  const W = Math.round(1536 * Q);
  const H = Math.round((SUBSTRATE.d / SUBSTRATE.w) * W);
  const { c, ctx } = canvas(W, H);
  const r = rng(11);
  ctx.fillStyle = "#121613";
  ctx.fillRect(0, 0, W, H);
  speckle(ctx, 0, 0, W, H, 9000, 0.035, r);
  const s = W / SUBSTRATE.w;
  ctx.fillStyle = "rgba(196,160,92,0.55)";
  for (let x = 1.2; x < SUBSTRATE.w - 1; x += 0.55) {
    ctx.fillRect(x * s, 0.5 * s, 4, 4);
    ctx.fillRect(x * s, H - 0.5 * s, 4, 4);
  }
  ctx.beginPath();
  ctx.moveTo(0.6 * s, 0.9 * s);
  ctx.lineTo(1.4 * s, 0.9 * s);
  ctx.lineTo(0.6 * s, 1.7 * s);
  ctx.fill();
  font(ctx, 500, 20 * Q, "mono");
  ctx.fillStyle = "rgba(220,225,230,0.42)";
  ctx.fillText("SV26-A1   ENGINEERING SAMPLE   2614", 1.6 * s, H - 1.0 * s);
  ctx.textAlign = "right";
  ctx.fillText("NJ / IL  ·  BUILT FROM SCRATCH", W - 1.6 * s, 1.5 * s);
  return c;
}

function paintBracket() {
  const W = Math.round(1024 * Q);
  const H = Math.round(((BRACKET.y1 - BRACKET.y0) / (BRACKET.z1 - BRACKET.z0)) * W);
  const { c, ctx } = canvas(W, H);
  const r = rng(19);
  ctx.fillStyle = "#6f737b";
  ctx.fillRect(0, 0, W, H);
  // Brushed steel.
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(255,255,255,${r() * 0.05})`;
    ctx.fillRect(0, r() * H, W, 1);
  }
  // Vent slots.
  ctx.fillStyle = "#0b0c0e";
  const sw = 7 * Q;
  for (let x = 14 * Q; x < W - 14 * Q; x += 16 * Q) {
    const y = H * 0.12;
    ctx.beginPath();
    ctx.roundRect(x, y, sw, H * 0.24, sw / 2);
    ctx.fill();
  }
  return c;
}

function paintPCB(routes: Route[]) {
  const bw = PCB.x1 - PCB.x0;
  const bd = PCB.z1 - PCB.z0;
  const W = Math.round(4096 * Q);
  const H = Math.round((bd / bw) * W);
  const s = W / bw;
  const { c, ctx } = canvas(W, H);
  const r = rng(3);
  const X = (x: number) => (x - PCB.x0) * s;
  const Z = (z: number) => (z - PCB.z0) * s;

  ctx.fillStyle = "#0a0d0c";
  ctx.fillRect(0, 0, W, H);
  speckle(ctx, 0, 0, W, H, 60000, 0.02, r);

  // Inner-layer ghosts: faint orthogonal traces for depth.
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(120,160,140,0.045)";
  ctx.lineWidth = 0.1 * s;
  for (let i = 0; i < 320; i++) {
    let x = PCB.x0 + r() * bw;
    let z = PCB.z0 + r() * bd;
    ctx.beginPath();
    ctx.moveTo(X(x), Z(z));
    for (let k = 0; k < 3; k++) {
      if (r() < 0.5) x += (r() - 0.5) * 24;
      else z += (r() - 0.5) * 24;
      ctx.lineTo(X(x), Z(z));
    }
    ctx.stroke();
  }

  // Ground pour hatch under the power stage.
  ctx.strokeStyle = "rgba(150,190,165,0.05)";
  ctx.lineWidth = 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(X(phaseX(6) - 5), Z(-36), (phaseX(0) - phaseX(6) + 10) * s, 20 * s);
  ctx.clip();
  for (let k = -40; k < 120; k += 0.6) {
    ctx.beginPath();
    ctx.moveTo(X(phaseX(6) - 5 + k), Z(-36));
    ctx.lineTo(X(phaseX(6) - 5 + k - 20), Z(-16));
    ctx.stroke();
  }
  ctx.restore();

  // Outer-layer copper under the mask.
  ctx.strokeStyle = "rgba(150,190,165,0.17)";
  ctx.lineWidth = 0.13 * s;
  ctx.lineJoin = "round";
  for (const rt of routes) {
    ctx.beginPath();
    rt.pts.forEach(([x, z], i) => (i ? ctx.lineTo(X(x), Z(z)) : ctx.moveTo(X(x), Z(z))));
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(190,200,190,0.24)";
  ctx.lineWidth = 0.05 * s;
  for (const rt of routes) {
    const [x, z] = rt.pts[1];
    ctx.beginPath();
    ctx.arc(X(x), Z(z), 0.13 * s, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Mounting holes.
  for (const [x, z] of [
    [PCB.x0 + 4, PCB.z0 + 4],
    [PCB.x1 - 4, PCB.z0 + 4],
    [PCB.x1 - 4, PCB.z1 - 8],
    [-46, PCB.z1 - 8],
    [-20, -20],
    [20, -20],
    [-20, 18],
    [20, 18],
  ]) {
    ctx.fillStyle = "rgba(205,170,100,0.55)";
    ctx.beginPath();
    ctx.arc(X(x), Z(z), 1.6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#030303";
    ctx.beginPath();
    ctx.arc(X(x), Z(z), 1.0 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Silkscreen: part outlines, designators and section names.
  const silk = "rgba(232,232,226,0.34)";
  const silkText = "rgba(232,232,226,0.5)";
  ctx.strokeStyle = silk;
  ctx.lineWidth = 0.07 * s;
  const outline = (x0: number, z0: number, x1: number, z1: number, pad = 0.6) =>
    ctx.strokeRect(X(x0 - pad), Z(z0 - pad), (x1 - x0 + 2 * pad) * s, (z1 - z0 + 2 * pad) * s);
  const label = (t: string, x: number, z: number, px = 0.7, align: CanvasTextAlign = "left", w = 500) => {
    ctx.fillStyle = silkText;
    font(ctx, w, px * s, "mono");
    ctx.textAlign = align;
    ctx.fillText(t, X(x), Z(z));
  };
  const section = (t: string, x: number, z: number, align: CanvasTextAlign = "left") => {
    ctx.fillStyle = "rgba(232,232,226,0.26)";
    font(ctx, 800, 1.5 * s, "display", true);
    ctx.textAlign = align;
    ctx.fillText(t, X(x), Z(z));
  };

  outline(-SUBSTRATE.w / 2, -SUBSTRATE.d / 2, SUBSTRATE.w / 2, SUBSTRATE.d / 2, 0.8);
  label("U1", -SUBSTRATE.w / 2 - 0.6, -SUBSTRATE.d / 2 - 1.4);

  for (let i = 0; i < 7; i++) {
    const x = phaseX(i);
    outline(x - CHOKE.s / 2, CHOKE.z - CHOKE.s / 2, x + CHOKE.s / 2, CHOKE.z + CHOKE.s / 2, 0.4);
    outline(x - DRMOS.s / 2, DRMOS.z - DRMOS.s / 2, x + DRMOS.s / 2, DRMOS.z + DRMOS.s / 2, 0.3);
    label(`L${7 - i}`, x - CHOKE.s / 2, CHOKE.z - CHOKE.s / 2 - 0.9);
    label(`Q${7 - i}`, x + DRMOS.s / 2 + 0.6, DRMOS.z + 0.3);
  }
  section("POWER STAGE  ·  7 PHASES", phaseX(6) - CHOKE.s / 2, -35.4);
  label("ONE PHASE PER ROLE  ·  OLDEST → NEWEST", phaseX(0) + CHOKE.s / 2, -35.4, 0.7, "right");

  for (let i = 0; i < MEM_N; i++) {
    const m = memCentre(i);
    outline(m.x - MEM.w / 2, m.z - MEM.d / 2, m.x + MEM.w / 2, m.z + MEM.d / 2, 0.45);
  }
  section(`MEMORY  ·  ${MEM_N} CHANNELS`, MEM_X[0] - MEM.w / 2, MEM_Z[0] - MEM.d / 2 - 2.2);
  label("ONE PROJECT PER CHIP", MEM_X[2] + MEM.w / 2, MEM_Z[MEM_Z.length - 1] + MEM.d / 2 + 2.2, 0.7, "right");

  QFP.z.forEach((z, i) => {
    outline(QFP.x - QFP.s / 2 - 1.1, z - QFP.s / 2 - 1.1, QFP.x + QFP.s / 2 + 1.1, z + QFP.s / 2 + 1.1, 0.2);
    label(`U${20 + i}`, QFP.x + QFP.s / 2 + 1.6, z - QFP.s / 2 - 0.4);
  });
  section("BOOT ROM", QFP.x - QFP.s / 2 - 1.3, QFP.z[0] - QFP.s / 2 - 2.4);

  PORT.z.forEach((z, i) => {
    outline(PCB.x0, z - PORT.w / 2, PORT.x1, z + PORT.w / 2, 0.3);
    label(`J${i + 1}`, PORT.x1 + 1, z + 0.25);
  });
  section("DISPLAY OUT", PCB.x0 + 2, PORT.z[0] - PORT.w / 2 - 2.2);

  label("SV-PG26  REV 3.0  ·  PCIe GEN5 x16", FINGERS.x0, FINGERS.z0 - 1.3, 0.8);
  label("DESIGNED & BUILT BY S. VEJENDLA", FINGERS.x1, FINGERS.z0 - 1.3, 0.8, "right");
  label("NJ  ·  IL  ·  2026", PCB.x1 - 4, PCB.z1 - 3, 0.9, "right");
  return c;
}

/** Thin-film thickness across the die (green channel). */
function paintFilm(seed: number) {
  const { c, ctx } = canvas(256, 256);
  const r = rng(seed);
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, "rgb(0,40,0)");
  g.addColorStop(0.5, "rgb(0,150,0)");
  g.addColorStop(1, "rgb(0,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 7; i++) {
    const x = r() * 256;
    const y = r() * 256;
    const rad = 60 + r() * 110;
    const b = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const v = Math.round(r() * 255);
    b.addColorStop(0, `rgba(0,${v},0,0.55)`);
    b.addColorStop(1, `rgba(0,${v},0,0)`);
    ctx.fillStyle = b;
    ctx.fillRect(0, 0, 256, 256);
  }
  return c;
}

/* ------------------------------------------------------------------ */

/** Pixels per logo tile. */
const LOGO = 256;

type Mark = { color: string; logo?: string; logoScale?: number };

/** Tile `i` of a strip of `n`. */
export const logoUV = (i: number, n: number): [number, number, number, number] => [i / n, (i + 1) / n, 0, 1];

/**
 * A strip of logos, one per role or school in order, on the same white tiles the UI puts them on. The files
 * arrive after the first frame rather than holding it up: until then each
 * tile is blank in the brand's colour. Or the marks alone with nothing
 * behind them: `bare` in their own colours, `white` with those turned white,
 * to stand out on a chip painted the same colour.
 */
function logoStrip(marks: readonly Mark[], look: "tile" | "bare" | "white" = "tile"): THREE.Texture {
  const { c, ctx } = canvas(LOGO * marks.length, LOGO);
  const t = finish(() => {
    marks.forEach((j, i) => {
      if (look !== "tile") return;
      ctx.fillStyle = j.color;
      ctx.fillRect(i * LOGO, 0, LOGO, LOGO);
    });
    void Promise.all(
      marks.map(async (j, i) => {
        if (!j.logo) return;
        const img = new Image();
        img.src = j.logo;
        // A logo that won't load leaves its tile in the brand's colour.
        await img.decode().catch(() => {});
        if (!img.naturalWidth) return;
        const k = (LOGO * (j.logoScale ?? 1)) / Math.max(img.naturalWidth, img.naturalHeight);
        const w = img.naturalWidth * k;
        const h = img.naturalHeight * k;
        ctx.save();
        ctx.beginPath();
        ctx.rect(i * LOGO, 0, LOGO, LOGO);
        ctx.clip();
        ctx.fillStyle = "#fff";
        if (look === "tile") ctx.fillRect(i * LOGO, 0, LOGO, LOGO);
        ctx.imageSmoothingQuality = "high";
        // Tone mapping drains strong colours, most of all on a large tile.
        if (look === "bare") ctx.filter = "saturate(1.3)";
        ctx.drawImage(img, (i + 0.5) * LOGO - w / 2, (LOGO - h) / 2, w, h);
        ctx.restore();
        if (look === "white") {
          // Orange and scarlet are all red, their navy and black outlines have
          // none: the red channel alone is the mark in white, outline and all.
          const px = ctx.getImageData(i * LOGO, 0, LOGO, LOGO);
          for (let k = 0; k < px.data.length; k += 4) px.data[k + 1] = px.data[k + 2] = px.data[k];
          ctx.putImageData(px, i * LOGO, 0);
        }
      }),
    ).then(() => (t.needsUpdate = true));
    return c;
  });
  return t;
}

export function makeTextures(routes: Route[], low = false) {
  Q = low ? 0.5 : 1;
  readFonts();
  const hbmSide = finish(() => paintHbmSide());
  hbmSide.wrapS = hbmSide.wrapT = THREE.RepeatWrapping;
  return {
    film: finish(() => paintFilm(5), false),
    hbmFilm: finish(() => paintFilm(9), false),
    dieAlbedo: finish(() => paintDie("albedo")),
    dieGlow: finish(() => paintDie("glow"), false),
    hbmTop: finish(() => paintHbmTop()),
    hbmSide,
    substrate: finish(() => paintSubstrate()),
    pcb: finish(() => paintPCB(routes)),
    bracket: finish(() => paintBracket()),
    choke: finish(() => atlas("choke", "albedo", paintChoke)),
    chokeGlow: finish(() => atlas("choke", "glow", paintChoke), false),
    mem: finish(() => atlas("mem", "albedo", paintMem)),
    memGlow: finish(() => atlas("mem", "glow", paintMem), false),
    qfp: finish(() => atlas("qfp", "albedo", paintQfp)),
    qfpGlow: finish(() => atlas("qfp", "glow", paintQfp), false),
    port: finish(() => atlas("port", "albedo", paintPort)),
    portGlow: finish(() => atlas("port", "glow", paintPort), false),
    logos: logoStrip(EXPERIENCE),
    schools: logoStrip(EDUCATION, "bare"),
    schoolsLit: logoStrip(EDUCATION, "white"),
    edgeGlow: finish(() => paintEdgeGlow(), false),
    halo: finish(() => paintHalo(), false),
  };
}

export type Textures = ReturnType<typeof makeTextures>;
