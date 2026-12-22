/**
 * The card, in world units. +x east, +z toward the viewer, y up.
 *
 * Every room lives on its own part of the board, far enough from the others
 * that flying between rooms is a real journey across the card:
 *
 *    z -40 ┌──────────────────────────────────────────────────────────────┐
 *          │      ▣ ▣ ▣ ▣ ▣ ▣ ▣   power stage: one phase per role (Work)    │
 *     ┌─┐  │                                                              │
 *     │J│  │  ▤        ┌────────────┐          ▦ ▦ ▦                       │
 *     │J│  │  boot     │  package   │  ─────   ▦ ▦ ▦   memory: one chip    │
 *     │J│  │  ROMs     │ die + HBM  │          ▦ ▦ ▦   per project         │
 *     │J│  │  ▤        │  (Skills)  │          ▦ ▦ ▦   (Projects)          │
 *     └─┘  │ (Edu)     └────────────┘                                     │
 *   display│                ║║║║║║║║                                      │
 *   (Life) │        ▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮ edge fingers (Contact)             │
 *    z 34  └──────────────────────────────────────────────────────────────┘
 *
 * Geometry, textures, heat overlays, DOM anchors and camera targets all derive
 * from these numbers, so a label pinned to a part can never drift off it.
 */

import type { ViewId } from "./views";

export const PCB = { x0: -66, x1: 62, z0: -40, z1: 34, top: 0, thick: 0.32 };
export const FINGERS = { x0: -32, x1: 16, z0: 30.4, z1: 33.6, pitch: 0.55, w: 0.34, notch: [-18.7, -17.3] };

/* ---- Package (centre) ---- */
export const SUBSTRATE = { w: 30, d: 22, y0: 0, y1: 0.6 };
export const INTERPOSER = { w: 25.4, d: 14.6, y0: 0.6, y1: 0.72 };
export const DIE = { x0: -7, x1: 7, z0: -6.5, z1: 6.5, y0: 0.72, y1: 1.12 };
export const DIE_W = DIE.x1 - DIE.x0;
export const DIE_D = DIE.z1 - DIE.z0;
export const HBM = { w: 4.3, d: 4.0, y0: 0.72, y1: 1.42 };
export const HBM_X = 9.95;
export const HBM_Z = [-4.3, 0, 4.3];

/* ---- Power stage (north): seven phases, newest role on the right ---- */
export const CHOKE = { s: 5.2, h: 3.0, z: -25 };
/** The small chip in front of each choke; it carries the company's logo. */
export const DRMOS = { s: 3, h: 0.5, z: -19.7 };
export const VCAP = { r: 0.8, h: 2.4, z: -31 };
export const phaseX = (i: number) => 18 - i * 8;

/* ---- Memory (east): twelve chips, 3 columns x 4 rows ---- */
export const MEM = { w: 6.4, d: 5.2, h: 0.9 };
export const MEM_X = [29, 38.5, 48];
export const MEM_Z = [-15, -7.5, 0, 7.5];
export const memCentre = (i: number) => ({ x: MEM_X[i % 3], z: MEM_Z[Math.floor(i / 3)] });

/* ---- Boot ROMs (west): two QFPs ---- */
export const QFP = { s: 7.6, h: 0.9, x: -35, z: [-8, 6], legs: 14 };

/* ---- Display outputs (west edge): four ports through the bracket ---- */
export const PORT = { x0: -67.35, x1: -59.6, w: 5.6, h: 2.6, z: [-19.5, -10.5, -1.5, 7.5] };
export const BRACKET = { x0: -67.2, x1: -66.8, z0: -27, z1: 15, y0: -1.4, y1: 4.4 };

/* ------------------------------------------------------------------ *
 * The die floorplan. Only the GPCs are interactive (Skills); the rest is
 * drawn so the silicon reads as a real chip.
 * ------------------------------------------------------------------ */

export type Pattern = "sched" | "gpc" | "l2" | "io" | "reg";
export type DieBlock = { id: string; x0: number; z0: number; x1: number; z1: number; pattern: Pattern; label: string };

const M = 0.25;
export const DIE_BLOCKS: DieBlock[] = [];
const SCHED_X1 = DIE.x0 + M + 2.1;
{
  const gap = 0.12;
  const d = (DIE_D - 2 * M - gap * 6) / 7;
  for (let i = 0; i < 7; i++) {
    const z0 = DIE.z0 + M + i * (d + gap);
    DIE_BLOCKS.push({ id: `sched-${i}`, x0: DIE.x0 + M, x1: SCHED_X1, z0, z1: z0 + d, pattern: "sched", label: `WS${i}` });
  }
}
const GPC_X0 = SCHED_X1 + 0.25;
const GPC_W = 2.8;
const GPC_GAP = 0.2;
const L2_HALF = 1.1;
for (let i = 0; i < 6; i++) {
  const c = i % 3;
  const r = Math.floor(i / 3);
  const x0 = GPC_X0 + c * (GPC_W + GPC_GAP);
  DIE_BLOCKS.push({
    id: `gpc-${i}`,
    x0,
    x1: x0 + GPC_W,
    z0: r === 0 ? DIE.z0 + M : L2_HALF + 0.2,
    z1: r === 0 ? -L2_HALF - 0.2 : DIE.z1 - M,
    pattern: "gpc",
    label: `GPC${i}`,
  });
}
const GPC_X1 = GPC_X0 + 3 * GPC_W + 2 * GPC_GAP;
{
  const mid = (GPC_X0 + GPC_X1) / 2;
  DIE_BLOCKS.push(
    { id: "l2-0", x0: GPC_X0, x1: mid - 0.1, z0: -L2_HALF, z1: L2_HALF, pattern: "l2", label: "L2$ 0" },
    { id: "l2-1", x0: mid + 0.1, x1: GPC_X1, z0: -L2_HALF, z1: L2_HALF, pattern: "l2", label: "L2$ 1" },
  );
}
{
  const ex0 = GPC_X1 + 0.25;
  const ex1 = DIE.x1 - M;
  DIE_BLOCKS.push({ id: "io-0", x0: ex0, x1: ex1, z0: DIE.z0 + M, z1: -0.1, pattern: "io", label: "PCIe" });
  const d = (DIE.z1 - M - 0.1 - 0.3) / 4;
  for (let i = 0; i < 4; i++) {
    const a = 0.1 + i * (d + 0.1);
    DIE_BLOCKS.push({ id: `reg-${i}`, x0: ex0, x1: ex1, z0: a, z1: a + d, pattern: "reg", label: `R${i}` });
  }
}

/* ------------------------------------------------------------------ *
 * Interactive parts: one per item in a room.
 * ------------------------------------------------------------------ */

export type Kind = "gpc" | "choke" | "mem" | "qfp" | "port" | "edge";
export type Group = Exclude<ViewId, "index">;

export type Block = {
  id: string;
  group: Group;
  /** Index of the item inside its room (job, project, cluster, ...). */
  index: number;
  kind: Kind;
  /** Footprint on the board. */
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  /** Height of the top surface. */
  y: number;
};

const blocks: Block[] = [];

for (const d of DIE_BLOCKS)
  if (d.pattern === "gpc")
    blocks.push({ id: d.id, group: "skills", index: Number(d.id.slice(4)), kind: "gpc", x0: d.x0, x1: d.x1, z0: d.z0, z1: d.z1, y: DIE.y1 });

for (let i = 0; i < 7; i++) {
  const x = phaseX(i);
  const h = CHOKE.s / 2;
  blocks.push({ id: `vrm-${i}`, group: "work", index: i, kind: "choke", x0: x - h, x1: x + h, z0: CHOKE.z - h, z1: CHOKE.z + h, y: CHOKE.h });
}

for (let i = 0; i < 12; i++) {
  const c = memCentre(i);
  blocks.push({
    id: `mem-${i}`,
    group: "projects",
    index: i,
    kind: "mem",
    x0: c.x - MEM.w / 2,
    x1: c.x + MEM.w / 2,
    z0: c.z - MEM.d / 2,
    z1: c.z + MEM.d / 2,
    y: MEM.h,
  });
}

QFP.z.forEach((z, i) => {
  const h = QFP.s / 2;
  blocks.push({ id: `rom-${i}`, group: "education", index: i, kind: "qfp", x0: QFP.x - h, x1: QFP.x + h, z0: z - h, z1: z + h, y: QFP.h });
});

PORT.z.forEach((z, i) => {
  blocks.push({ id: `port-${i}`, group: "life", index: i, kind: "port", x0: PORT.x0, x1: PORT.x1, z0: z - PORT.w / 2, z1: z + PORT.w / 2, y: PORT.h });
});

/** Four lanes along the edge fingers, one per way to get in touch. */
export const LANE = { pitch: 9, w: 8.6 };
for (let i = 0; i < 4; i++) {
  const x = (FINGERS.x0 + FINGERS.x1) / 2 + (i - 1.5) * LANE.pitch;
  blocks.push({ id: `edge-${i}`, group: "contact", index: i, kind: "edge", x0: x - LANE.w / 2, x1: x + LANE.w / 2, z0: FINGERS.z0, z1: FINGERS.z1, y: 0.03 });
}

export const BLOCKS = blocks;
export const blockById = Object.fromEntries(BLOCKS.map((b) => [b.id, b]));

/** Where a part's label is pinned: the top centre, the mouth of a port, or the board end of a lane. */
export function blockCentre(b: Block): [number, number, number] {
  if (b.kind === "port") return [PORT.x0 - 0.05, PORT.h / 2, (b.z0 + b.z1) / 2];
  if (b.kind === "edge") return [(b.x0 + b.x1) / 2, b.y, b.z0];
  return [(b.x0 + b.x1) / 2, b.y, (b.z0 + b.z1) / 2];
}

/** Each room's part of the board, for callouts and camera targets. */
export const REGION: Record<Group, [number, number, number]> = {
  work: [phaseX(3), CHOKE.h, CHOKE.z],
  projects: [MEM_X[1], MEM.h, (MEM_Z[0] + MEM_Z[3]) / 2],
  skills: [(GPC_X0 + GPC_X1) / 2, DIE.y1, 0],
  education: [QFP.x, QFP.h, (QFP.z[0] + QFP.z[1]) / 2],
  life: [PORT.x0, PORT.h / 2, (PORT.z[0] + PORT.z[3]) / 2],
  contact: [(FINGERS.x0 + FINGERS.x1) / 2, 0.03, (FINGERS.z0 + FINGERS.z1) / 2],
};

/** World points the DOM pins things to. */
export const ANCHORS: Record<string, [number, number, number]> = (() => {
  const a: Record<string, [number, number, number]> = {};
  for (const b of BLOCKS) {
    a[b.id] = blockCentre(b);
    // Where a cable leaves: off the board from a lane, out of the east side of a ROM.
    if (b.kind === "edge") a[`${b.id}-out`] = [(b.x0 + b.x1) / 2, -PCB.thick, PCB.z1];
    if (b.kind === "qfp") a[`${b.id}-out`] = [b.x1 + 2.6, 0.1, (b.z0 + b.z1) / 2];
  }
  for (const g in REGION) a[`g-${g}`] = REGION[g as Group];
  return a;
})();
