/**
 * The package, in world units. +x east, +z toward the viewer, y up.
 *
 * Everything 3D, from geometry and textures to heat overlays, anchors and
 * camera targets, derives from these numbers, so the drawing on the die, the
 * glow over it and the labels pinned to it can never disagree.
 *
 *            ┌──────── interposer ────────────────────────────────┐
 *            │ ┌─────┐ ┌───────────────────────────────┐ ┌─────┐ │
 *            │ │ HBM │ │ SCHED │  GPC0  GPC1  GPC2 │ IO  │ │ HBM │ │
 *            │ │  0  │ │  7    │──────  L2  ───────│     │ │  3  │ │
 *            │ │ ... │ │ lanes │  GPC3  GPC4  GPC5 │ REG │ │ ... │ │
 *            │ └─────┘ └───────────────────────────────┘ └─────┘ │
 *            └────────────────────────────────────────────────────┘
 *                         ║║║ traces to the edge fingers ║║║
 */

import type { ViewId } from "./views";

export const PCB = { x0: -50, x1: 50, z0: -50, z1: 25, top: 0, thick: 0.3 };
export const FINGERS = { x0: -22, x1: 22, z0: 21.6, z1: 24.6, pitch: 0.5, w: 0.32 };

export const SUBSTRATE = { w: 30, d: 22, y0: 0, y1: 0.6 };
export const INTERPOSER = { w: 25.4, d: 14.6, y0: 0.6, y1: 0.72 };

export const DIE = { x0: -7, x1: 7, z0: -6.5, z1: 6.5, y0: 0.72, y1: 1.12 };
export const DIE_W = DIE.x1 - DIE.x0;
export const DIE_D = DIE.z1 - DIE.z0;

export const HBM = { w: 4.3, d: 4.0, y0: 0.72, y1: 1.42 };
export const HBM_X = 9.95;
export const HBM_Z = [-4.3, 0, 4.3];

/** Stack centre for stack s (0..2 west, 3..5 east), back to front. */
export const hbmCentre = (s: number) => ({
  x: s < 3 ? -HBM_X : HBM_X,
  z: HBM_Z[s % 3],
});

export type Pattern = "sched" | "gpc" | "l2" | "io" | "reg" | "hbm";

export type Block = {
  id: string;
  /** The room that owns this block. Clicking it flies there. */
  group: Exclude<ViewId, "index">;
  /** Index of the item inside its room (job, project, cluster, ...). */
  index: number;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  /** Height of the surface the block is drawn on. */
  y: number;
  pattern: Pattern;
  label: string;
  /** HBM only: the stack the block sits on. */
  stack?: number;
};

const M = 0.25; // die-edge margin
const blocks: Block[] = [];

/* Scheduler: seven lanes stacked down the west strip — one per role. */
const SCHED_X0 = DIE.x0 + M;
const SCHED_X1 = SCHED_X0 + 2.1;
{
  const gap = 0.12;
  const n = 7;
  const span = DIE_D - 2 * M;
  const d = (span - gap * (n - 1)) / n;
  for (let i = 0; i < n; i++) {
    const z0 = DIE.z0 + M + i * (d + gap);
    blocks.push({
      id: `sched-${i}`,
      group: "work",
      index: i,
      x0: SCHED_X0,
      x1: SCHED_X1,
      z0,
      z1: z0 + d,
      y: DIE.y1,
      pattern: "sched",
      label: `WS${i}`,
    });
  }
}

/* GPCs: two rows of three either side of the L2 band — one per skill set. */
const GPC_X0 = SCHED_X1 + 0.25;
const GPC_W = 2.8;
const GPC_GAP = 0.2;
const L2_HALF = 1.1;
{
  for (let i = 0; i < 6; i++) {
    const c = i % 3;
    const r = Math.floor(i / 3);
    const x0 = GPC_X0 + c * (GPC_W + GPC_GAP);
    const z0 = r === 0 ? DIE.z0 + M : L2_HALF + 0.2;
    const z1 = r === 0 ? -L2_HALF - 0.2 : DIE.z1 - M;
    blocks.push({
      id: `gpc-${i}`,
      group: "skills",
      index: i,
      x0,
      x1: x0 + GPC_W,
      z0,
      z1,
      y: DIE.y1,
      pattern: "gpc",
      label: `GPC${i}`,
    });
  }
}
const GPC_X1 = GPC_X0 + 3 * GPC_W + 2 * GPC_GAP;

/* L2: the central band, split into two slices — one per school. */
{
  const mid = (GPC_X0 + GPC_X1) / 2;
  blocks.push(
    {
      id: "l2-0",
      group: "education",
      index: 0,
      x0: GPC_X0,
      x1: mid - 0.1,
      z0: -L2_HALF,
      z1: L2_HALF,
      y: DIE.y1,
      pattern: "l2",
      label: "L2$ 0",
    },
    {
      id: "l2-1",
      group: "education",
      index: 1,
      x0: mid + 0.1,
      x1: GPC_X1,
      z0: -L2_HALF,
      z1: L2_HALF,
      y: DIE.y1,
      pattern: "l2",
      label: "L2$ 1",
    },
  );
}

/* East strip: host interface on top (contact), register file below (life). */
const EAST_X0 = GPC_X1 + 0.25;
const EAST_X1 = DIE.x1 - M;
blocks.push({
  id: "io-0",
  group: "contact",
  index: 0,
  x0: EAST_X0,
  x1: EAST_X1,
  z0: DIE.z0 + M,
  z1: -0.1,
  y: DIE.y1,
  pattern: "io",
  label: "PCIe",
});
{
  const gap = 0.1;
  const z0 = 0.1;
  const span = DIE.z1 - M - z0;
  const d = (span - gap * 3) / 4;
  for (let i = 0; i < 4; i++) {
    const a = z0 + i * (d + gap);
    blocks.push({
      id: `reg-${i}`,
      group: "life",
      index: i,
      x0: EAST_X0,
      x1: EAST_X1,
      z0: a,
      z1: a + d,
      y: DIE.y1,
      pattern: "reg",
      label: `R${i}`,
    });
  }
}

/* HBM: the east column holds the projects, four pseudo-channels (2 x 2) per
 * stack, back stack first — so the Projects room, which looks at that column,
 * can see every one of them. The west column is the same part, unused. */
export const HBM_M = 0.18;
export const HBM_GAP = 0.12;
for (let i = 0; i < 12; i++) {
  const s = 3 + Math.floor(i / 4);
  const q = i % 4;
  const c = hbmCentre(s);
  const w = (HBM.w - 2 * HBM_M - HBM_GAP) / 2;
  const d = (HBM.d - 2 * HBM_M - HBM_GAP) / 2;
  const x0 = c.x - HBM.w / 2 + HBM_M + (q % 2) * (w + HBM_GAP);
  const z0 = c.z - HBM.d / 2 + HBM_M + Math.floor(q / 2) * (d + HBM_GAP);
  blocks.push({
    id: `hbm-${i}`,
    group: "projects",
    index: i,
    x0,
    x1: x0 + w,
    z0,
    z1: z0 + d,
    y: HBM.y1,
    pattern: "hbm",
    label: `CH${q}`,
    stack: s,
  });
}

export const BLOCKS = blocks;
export const blockById = Object.fromEntries(BLOCKS.map((b) => [b.id, b]));

export const blockCentre = (b: Block): [number, number, number] => [
  (b.x0 + b.x1) / 2,
  b.y,
  (b.z0 + b.z1) / 2,
];

/** Bounding box of a whole room's blocks. */
export function groupBounds(group: Block["group"]) {
  const bs = BLOCKS.filter((b) => b.group === group);
  return {
    x0: Math.min(...bs.map((b) => b.x0)),
    x1: Math.max(...bs.map((b) => b.x1)),
    z0: Math.min(...bs.map((b) => b.z0)),
    z1: Math.max(...bs.map((b) => b.z1)),
    y: bs[0].y,
  };
}

/** World points the DOM pins things to (callouts, cluster tags). */
export const ANCHORS: Record<string, [number, number, number]> = (() => {
  const a: Record<string, [number, number, number]> = {};
  for (const b of BLOCKS) a[b.id] = blockCentre(b);
  const g = (id: Block["group"]) => {
    const r = groupBounds(id);
    return [(r.x0 + r.x1) / 2, r.y, (r.z0 + r.z1) / 2] as [number, number, number];
  };
  a["g-work"] = g("work");
  a["g-skills"] = [(GPC_X0 + GPC_X1) / 2, DIE.y1, -3.8];
  a["g-education"] = g("education");
  a["g-life"] = g("life");
  a["g-contact"] = g("contact");
  a["g-projects"] = [HBM_X, HBM.y1, 4.3];
  return a;
})();
