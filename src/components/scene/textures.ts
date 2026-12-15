import * as THREE from "three";
import { BLOCKS, DIE, DIE_D, DIE_W, HBM, HBM_GAP, HBM_M, PCB, SUBSTRATE, type Block } from "@/lib/chip";
import type { Route } from "@/lib/routes";

/**
 * Procedural textures. Every surface is drawn here at load time: there are no
 * image assets. The die is drawn twice from the same code: once as the
 * physical surface (albedo), once as a glow mask (white lines on black) that
 * the heat overlays sample, so a block "lights up" along its own circuitry.
 */

type Mode = "albedo" | "glow";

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
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return { c, ctx };
}

function finish(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
}

/* ------------------------------------------------------------------ *
 * Drawing primitives
 * ------------------------------------------------------------------ */

type Ctx = CanvasRenderingContext2D;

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

/** Standard-cell logic: rows of random short rectangles. Reads as "noise". */
function cells(ctx: Ctx, x: number, y: number, w: number, h: number, r: () => number, ink: (a: number) => string, density = 1) {
  const pitch = 4;
  for (let yy = y; yy < y + h - 2; yy += pitch) {
    let xx = x + r() * 6;
    while (xx < x + w - 2) {
      const len = 2 + r() * 12;
      if (r() < 0.72 * density) {
        ctx.fillStyle = ink(0.05 + r() * 0.16);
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

/* ------------------------------------------------------------------ *
 * Block patterns
 * ------------------------------------------------------------------ */

function drawGPC(ctx: Ctx, x: number, y: number, w: number, h: number, ink: (a: number) => string, r: () => number) {
  const g = 10;
  const cols = 2;
  const rows = 3;
  const smw = (w - g * (cols + 1)) / cols;
  const smh = (h - g * (rows + 1)) / rows;

  // Crossbar spine down the middle.
  ctx.strokeStyle = ink(0.35);
  ctx.lineWidth = 1;
  vlines(ctx, x + w / 2 - 4, y + g, 8, h - 2 * g, 2.5);

  for (let c = 0; c < cols; c++) {
    for (let rr = 0; rr < rows; rr++) {
      const sx = x + g + c * (smw + g);
      const sy = y + g + rr * (smh + g);
      frame(ctx, sx, sy, smw, smh, ink(0.5), 1.2);

      // L1 / shared memory.
      const l1 = smh * 0.2;
      ctx.strokeStyle = ink(0.32);
      ctx.lineWidth = 1;
      hlines(ctx, sx + 6, sy + 6, smw - 12, l1 - 6, 3);

      // Four processing blocks: CUDA cores + a tensor core each.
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

      // Register file.
      const ry = py + ph + 4;
      ctx.strokeStyle = ink(0.3);
      vlines(ctx, sx + 6, ry, smw - 12, sy + smh - ry - 6, 3);
    }
  }
}

function drawL2(ctx: Ctx, x: number, y: number, w: number, h: number, ink: (a: number) => string) {
  const cols = 8;
  const g = 6;
  const xbar = 22;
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
  // Crossbar between the two rows of banks.
  ctx.strokeStyle = ink(0.4);
  vlines(ctx, x + g, y + g + bh + 4, w - 2 * g, xbar - 8, 4);
}

function drawSched(ctx: Ctx, x: number, y: number, w: number, h: number, ink: (a: number) => string, r: () => number) {
  cells(ctx, x + 4, y + 4, w - 8, h - 8, r, ink, 0.6);
  // Warp slots down the left, an issue queue across the middle.
  const slot = (h - 20) / 3;
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = ink(0.3);
    ctx.fillRect(x + 8, y + 8 + i * (slot + 2), slot * 0.9, slot - 2);
  }
  const qx = x + 16 + slot;
  const qw = w - (qx - x) - 10;
  const n = 10;
  const sw = (qw - (n - 1) * 3) / n;
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < n; i++) {
      frame(ctx, qx + i * (sw + 3), y + h * (0.24 + row * 0.3), sw, h * 0.22, ink(0.42), 1);
    }
  }
  ctx.strokeStyle = ink(0.32);
  ctx.lineWidth = 1;
  hlines(ctx, qx, y + h * 0.82, qw, h * 0.12, 3);
}

function drawIO(ctx: Ctx, x: number, y: number, w: number, h: number, ink: (a: number) => string) {
  const n = 14;
  const lh = (h - 12) / n;
  for (let i = 0; i < n; i++) {
    const ly = y + 6 + i * lh;
    frame(ctx, x + 6, ly + 2, w - lh - 14, lh - 4, ink(0.36), 1);
    ctx.strokeStyle = ink(0.26);
    vlines(ctx, x + 10, ly + 5, w - lh - 22, lh - 10, 4);
    ctx.fillStyle = ink(0.5);
    ctx.fillRect(x + w - lh - 4, ly + 3, lh - 6, lh - 6);
  }
}

function drawReg(ctx: Ctx, x: number, y: number, w: number, h: number, ink: (a: number) => string, r: () => number) {
  const p = 7;
  for (let yy = y + 6; yy < y + h - 8; yy += p)
    for (let xx = x + 6; xx < x + w - 8; xx += p) {
      ctx.fillStyle = ink(0.14 + r() * 0.3);
      ctx.fillRect(xx, yy, p - 2.5, p - 2.5);
    }
}

/* ------------------------------------------------------------------ *
 * Die
 * ------------------------------------------------------------------ */

/** Texture resolution multiplier; the low tier draws at half size. */
let Q = 1;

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
    // Logic fill everywhere a block isn't, then a seal ring at the edge.
    cells(ctx, 0, 0, W, H, r, (a) => `rgba(${light},${a * 0.6})`);
    frame(ctx, 8, 8, W - 16, H - 16, `rgba(${light},0.4)`, 3);
    frame(ctx, 18, 18, W - 36, H - 36, `rgba(${light},0.2)`, 1.5);
  }

  const toPx = (b: Block) => ({
    x: (b.x0 - DIE.x0) * S,
    y: (b.z0 - DIE.z0) * S,
    w: (b.x1 - b.x0) * S,
    h: (b.z1 - b.z0) * S,
  });

  const base: Record<string, string> = {
    gpc: "#101116",
    l2: "#16171c",
    sched: "#121318",
    io: "#131418",
    reg: "#15161b",
  };

  for (const b of BLOCKS) {
    if (b.pattern === "hbm") continue;
    const { x, y, w, h } = toPx(b);
    if (mode === "albedo") {
      ctx.fillStyle = base[b.pattern];
      ctx.fillRect(x, y, w, h);
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(x, y, w, h);
    }
    if (b.pattern === "gpc") drawGPC(ctx, x, y, w, h, ink, r);
    if (b.pattern === "l2") drawL2(ctx, x, y, w, h, ink);
    if (b.pattern === "sched") drawSched(ctx, x, y, w, h, ink, r);
    if (b.pattern === "io") drawIO(ctx, x, y, w, h, ink);
    if (b.pattern === "reg") drawReg(ctx, x, y, w, h, ink, r);
    frame(ctx, x, y, w, h, ink(0.6), 2);

    if (mode === "albedo") {
      ctx.font = "600 15px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillStyle = `rgba(${light},0.5)`;
      ctx.fillText(b.label, x + 8, y + h - 8);
    }
  }

  if (mode === "albedo") {
    ctx.font = "700 22px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = `rgba(${light},0.42)`;
    ctx.fillText("AD-SV26  ·  REV A1  ·  © 2026 S.VEJENDLA", 34, H - 30);
  }

  return c;
}

/* ------------------------------------------------------------------ *
 * HBM
 * ------------------------------------------------------------------ */

function paintHbmTop(mode: Mode) {
  const W = Math.round(640 * Q);
  const H = Math.round((HBM.d / HBM.w) * W);
  const { c, ctx } = canvas(W, H);
  const glow = mode === "glow";
  const ink = (a: number) => `rgba(${glow ? "255,255,255" : "190,196,210"},${glow ? Math.min(1, a * 2) : a})`;
  ctx.fillStyle = glow ? "#000" : "#121317";
  ctx.fillRect(0, 0, W, H);

  // Four pseudo-channels in a 2 x 2, each a 3 x 4 grid of banks.
  const px = W / HBM.w;
  const m = HBM_M * px;
  const gap = HBM_GAP * px;
  const w = (W - 2 * m - gap) / 2;
  const h = (H - 2 * m - gap) / 2;
  for (let ch = 0; ch < 4; ch++) {
    const x0 = m + (ch % 2) * (w + gap);
    const y0 = m + Math.floor(ch / 2) * (h + gap);
    if (glow) {
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(x0, y0, w, h);
    }
    frame(ctx, x0, y0, w, h, ink(0.5), 2);
    const cols = 3;
    const rows = 4;
    const g = 6;
    const bw = (w - g * (cols + 1)) / cols;
    const bh = (h - g * (rows + 1)) / rows;
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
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
  // Eight DRAM dies on a base logic die, with bond layers between.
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
 * Substrate & board
 * ------------------------------------------------------------------ */

function paintSubstrate() {
  const W = Math.round(1536 * Q);
  const H = Math.round((SUBSTRATE.d / SUBSTRATE.w) * W);
  const { c, ctx } = canvas(W, H);
  const r = rng(11);
  ctx.fillStyle = "#121613";
  ctx.fillRect(0, 0, W, H);
  // Fine speckle so it reads as laminate, not plastic.
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = `rgba(255,255,255,${r() * 0.035})`;
    ctx.fillRect(r() * W, r() * H, 1.5, 1.5);
  }
  // Ring of land pads.
  const s = W / SUBSTRATE.w;
  ctx.fillStyle = "rgba(196,160,92,0.55)";
  for (let x = 1.2; x < SUBSTRATE.w - 1; x += 0.55) {
    ctx.fillRect(x * s, 0.5 * s, 4, 4);
    ctx.fillRect(x * s, H - 0.5 * s, 4, 4);
  }
  // Pin-1 marker and the part number.
  ctx.beginPath();
  ctx.moveTo(0.6 * s, 0.9 * s);
  ctx.lineTo(1.4 * s, 0.9 * s);
  ctx.lineTo(0.6 * s, 1.7 * s);
  ctx.fill();
  ctx.font = "600 20px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillStyle = "rgba(220,225,230,0.42)";
  ctx.fillText("SV26-A1   ENGINEERING SAMPLE   2614", 1.6 * s, H - 1.0 * s);
  ctx.textAlign = "right";
  ctx.fillText("NJ / IL  ·  BUILT FROM SCRATCH", W - 1.6 * s, 1.5 * s);
  return c;
}

function paintPCB(routes: Route[]) {
  const bw = PCB.x1 - PCB.x0;
  const bd = PCB.z1 - PCB.z0;
  const W = Math.round(3072 * Q);
  const H = Math.round((bd / bw) * W);
  const s = W / bw;
  const { c, ctx } = canvas(W, H);
  const r = rng(3);
  const X = (x: number) => (x - PCB.x0) * s;
  const Z = (z: number) => (z - PCB.z0) * s;

  ctx.fillStyle = "#0a0d0c";
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 40000; i++) {
    ctx.fillStyle = `rgba(255,255,255,${r() * 0.02})`;
    ctx.fillRect(r() * W, r() * H, 2, 2);
  }

  // Inner-layer ghosts: faint random traces for depth.
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(120,160,140,0.05)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 180; i++) {
    let x = PCB.x0 + r() * bw;
    let z = PCB.z0 + r() * bd;
    ctx.beginPath();
    ctx.moveTo(X(x), Z(z));
    for (let k = 0; k < 3; k++) {
      if (r() < 0.5) x += (r() - 0.5) * 20;
      else z += (r() - 0.5) * 20;
      ctx.lineTo(X(x), Z(z));
    }
    ctx.stroke();
  }

  // Outer-layer copper under the mask.
  ctx.strokeStyle = "rgba(150,190,165,0.16)";
  ctx.lineWidth = 0.13 * s;
  ctx.lineJoin = "round";
  for (const rt of routes) {
    ctx.beginPath();
    rt.pts.forEach(([x, z], i) => (i ? ctx.lineTo(X(x), Z(z)) : ctx.moveTo(X(x), Z(z))));
    ctx.stroke();
  }
  // Vias at the bends.
  ctx.strokeStyle = "rgba(190,200,190,0.22)";
  ctx.lineWidth = 3;
  for (const rt of routes) {
    const [x, z] = rt.pts[1];
    ctx.beginPath();
    ctx.arc(X(x), Z(z), 0.13 * s, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Silkscreen.
  ctx.strokeStyle = "rgba(235,235,230,0.28)";
  ctx.lineWidth = 3;
  ctx.strokeRect(X(-SUBSTRATE.w / 2 - 0.8), Z(-SUBSTRATE.d / 2 - 0.8), (SUBSTRATE.w + 1.6) * s, (SUBSTRATE.d + 1.6) * s);
  ctx.fillStyle = "rgba(235,235,230,0.4)";
  ctx.font = `600 ${0.7 * s}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillText("U1", X(-SUBSTRATE.w / 2 - 0.6), Z(-SUBSTRATE.d / 2 - 1.3));
  ctx.font = `600 ${0.55 * s}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillText("SV-PG26 REV 2.0  ·  PCIe Gen5 x16", X(-21.5), Z(20.6));
  ctx.textAlign = "right";
  ctx.fillText("DESIGNED IN NJ  ·  MADE OF CURIOSITY", X(21.5), Z(20.6));
  return c;
}

/** Thin-film thickness across the die (green channel), so the silicon
 *  shimmers through a band of colours instead of one flat tint. */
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

export function makeTextures(routes: Route[], low = false) {
  Q = low ? 0.5 : 1;
  const dieAlbedo = finish(paintDie("albedo"));
  const dieGlow = finish(paintDie("glow"), false);
  const hbmTop = finish(paintHbmTop("albedo"));
  const hbmGlow = finish(paintHbmTop("glow"), false);
  const hbmSide = finish(paintHbmSide());
  hbmSide.wrapS = hbmSide.wrapT = THREE.RepeatWrapping;
  const substrate = finish(paintSubstrate());
  const pcb = finish(paintPCB(routes));
  const film = finish(paintFilm(5), false);
  const hbmFilm = finish(paintFilm(9), false);
  return { film, hbmFilm, dieAlbedo, dieGlow, hbmTop, hbmGlow, hbmSide, substrate, pcb };
}

export type Textures = ReturnType<typeof makeTextures>;
