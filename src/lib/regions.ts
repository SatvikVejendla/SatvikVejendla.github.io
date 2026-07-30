import { ACCENT, AccentName, PROJECTS } from "./data";

/**
 * The die floorplan.
 *
 * Packed the way real silicon is: functional blocks tile the die with narrow
 * gutters between them, not open substrate. Everything — the 3D geometry, the
 * camera poses and the routing — derives from these constants.
 *
 * Coordinate system: +x is east, +z is south (toward the viewer), y is up.
 *
 *   z -11.5 ┌──────────────┬──────────────┬───────────────┐
 *           │  SM ARRAY    │   MEMORY     │  WARP SCHED   │
 *           │  3 x 2       │   3 x 4      │   7 lanes     │
 *    -4.65  ├──────────────┤              │               │
 *           │ REGISTER FILE│              │               │
 *    -1.45  ├──────────────┴──────────────┴───────────────┤
 *           │           L2 CACHE  (central band)          │
 *     2.2   ├─────────────────────────────────────────────┤
 *           │           PCIe / HOST INTERFACE             │
 *     5.6   └─────────────────────────────────────────────┘
 */

export const DIE_W = 33;
export const DIE_D = 19.2;
/** The die is not centred on the origin; its blocks sit north of it. */
export const DIE_CZ = -3.0;
export const DIE_H = 0.5;

/** Gutter between adjacent blocks — the reason the die reads as packed. */
export const GUTTER = 0.35;

/* --- Memory array (projects) — centre-north, on-die ---------------- *
 * Read from directly overhead, three across; scrolling advances a row.
 * ------------------------------------------------------------------- */
export const MEM_COLS = 3;
export const MEM_ROWS = Math.ceil(PROJECTS.length / MEM_COLS);
export const MEM_CELL = { w: 3.2, d: 2.5 };
/** Row 0 sits against the L2 band; the array runs north from there. */
export const MEM_Z0 = -2.75;
export const memRowZ = (r: number) => MEM_Z0 - r * MEM_CELL.d;
export const memColX = (c: number) => (c - (MEM_COLS - 1) / 2) * MEM_CELL.w;
export const memRowOf = (i: number) => Math.floor(i / MEM_COLS);
export const memPos = (i: number) => ({
  x: memColX(i % MEM_COLS),
  z: memRowZ(memRowOf(i)),
});
/**
 * Where a portrait camera aims. North of the array's own centre, so the grid
 * lands below the section header rather than under it — the projection view
 * offset has already lifted everything by a fifth of the viewport.
 */
export const MEM_VIEW_Z = (MEM_Z0 + memRowZ(MEM_ROWS - 1)) / 2 - 3.4;

export const MEM_W = MEM_COLS * MEM_CELL.w;
export const MEM_D = MEM_ROWS * MEM_CELL.d;

/* --- SM clusters (skills) — north-west ---------------------------- */
export const SM_CELL = { w: 3.1, d: 3.1 };
export const SM_ORIGIN = { x: -12.9, z: -9.3 };
export const smPos = (i: number) => ({
  x: SM_ORIGIN.x + (i % 3) * SM_CELL.w,
  z: SM_ORIGIN.z + Math.floor(i / 3) * SM_CELL.d,
});
export const SM_CENTRE = {
  x: SM_ORIGIN.x + SM_CELL.w,
  z: SM_ORIGIN.z + SM_CELL.d / 2,
};

/* --- Register file (off-clock) — tucked under the SM array -------- */
export const REG = { x: -9.8, z: -2.9, w: 9.3, d: 2.9 };

/* --- Warp-scheduler lanes (experience) — east --------------------- */
export const LANE_X0 = 6.6;
export const LANE_X1 = 15.4;
export const LANE_GAP = 1.35;
export const laneZ = (j: number) => -10.2 + j * LANE_GAP;

/* --- L2 cache (education) — the central band ---------------------- */
export const L2 = { x: 0, z: 0.5, w: 22, d: 3.4 };

/* --- PCIe fingers (contact) — south edge -------------------------- */
export const PCIE = { x: 0, z: 4.4, w: 24, d: 2.4 };

/* --- Network-on-chip -------------------------------------------------
 * Short runs only: with the blocks packed this tightly the traces become
 * stubs between neighbours, which is what a real die looks like.
 * ------------------------------------------------------------------- */
/** Runs between the two SM cluster rows, touching both. */
export const SM_BUS_Z = SM_ORIGIN.z + SM_CELL.d / 2;
/** The north–south riser linking the SM bus down to L2. */
export const SM_RISER_X = -4.95;
/** The lanes' dispatch towers all sit on this spine. */
export const KERNEL_SPINE_X = LANE_X0 - 0.9;
/** The gutter line between the memory array and the L2 band. */
export const MEM_BUS_Z = MEM_Z0 - MEM_CELL.d / 2 - GUTTER / 2;

export type RegionId =
  "host" | "memory" | "kernels" | "sm" | "cache" | "registers" | "io";

export type Pose = {
  pos: [number, number, number];
  target: [number, number, number];
  /** Field of view, so the overview can breathe wider than the close-ups. */
  fov: number;
};

export type Region = {
  id: RegionId;
  /** Short technical code shown in the HUD. */
  code: string;
  /** The die block this maps onto. */
  block: string;
  /** The human-readable section name. */
  label: string;
  accent: AccentName;
  color: string;
  /**
   * `narrow` is set on portrait viewports, where the horizontal field of view
   * collapses to under half the vertical one. A block that fits across a
   * desktop can fall off both sides of a phone unless the pose says otherwise.
   */
  pose: (focus: number, narrow?: boolean) => Pose;
  /**
   * Where this section's layout leaves room for the die, as a fraction of the
   * viewport. Applied as a projection view offset, so the framed block slides
   * out from under the content without ever tilting.
   * Negative x pushes the subject right; negative y pushes it down.
   */
  frame: { x: number; y: number };
};

export const REGIONS: Record<RegionId, Region> = {
  host: {
    id: "host",
    code: "0x00",
    block: "DEVICE",
    label: "Overview",
    accent: "cyan",
    color: ACCENT.cyan,
    // Low and far, so the die reads as a horizon under the title.
    pose: () => ({ pos: [0, 12.5, 28], target: [0, 0, DIE_CZ], fov: 42 }),
    frame: { x: 0, y: -0.24 },
  },

  memory: {
    id: "memory",
    code: "0x10",
    block: "MEMORY ARRAY",
    label: "Projects",
    accent: "purple",
    color: ACCENT.purple,
    // Straight down over one row of three. Scrolling walks the array north,
    // so the rows travel down the screen the way a list would.
    /*
     * Three banks across is 9.6 units wide. A portrait camera at desktop
     * height sees barely four of them, so the outer columns fall off both
     * edges — pull back until the whole array is on screen at once. From
     * there a row is picked out by lighting rather than by flying to it, so
     * the pose holds still and only the highlight moves.
     */
    pose: (f, narrow) =>
      narrow
        ? {
            pos: [0, 26, MEM_VIEW_Z + 6.2],
            target: [0, 0.5, MEM_VIEW_Z],
            fov: 42,
          }
        : {
            pos: [0, 10.4, memRowZ(f) + 2.6],
            target: [0, 0.5, memRowZ(f)],
            fov: 42,
          },
    frame: { x: 0, y: -0.02 },
  },

  kernels: {
    id: "kernels",
    code: "0x20",
    block: "WARP SCHEDULER",
    label: "Experience",
    accent: "orange",
    color: ACCENT.orange,
    pose: (f) => ({
      pos: [3.0, 4.0, laneZ(f) + 7.0],
      target: [11.0, 0.6, laneZ(f)],
      fov: 45,
    }),
    frame: { x: -0.15, y: -0.1 },
  },

  sm: {
    id: "sm",
    code: "0x30",
    block: "SM ARRAY",
    label: "Skills",
    accent: "green",
    color: ACCENT.green,
    // Near top-down: the on-screen 3x2 grid sits over the physical 3x2 array.
    pose: (f, narrow) => {
      const p = smPos(f);
      const { x: cx, z: cz } = SM_CENTRE;
      // Three clusters across is 9.3 units; a portrait camera at this height
      // sees under half of that, so the array spills off both edges. Pull
      // back and stop drifting — with the whole grid framed there is nowhere
      // to drift to, and the overlay picks the cluster out anyway.
      if (narrow) {
        // Aim north of the array so it lands in the middle of the frame: the
        // view offset has already lifted everything by a fifth of the
        // viewport, which at this distance is about 4.7 units of die.
        // As far forward as the array's own width allows: any closer and the
        // outer columns start leaving the frame again.
        const z = cz - 4.7;
        return { pos: [cx, 22.5, z + 5], target: [cx, 0.3, z], fov: 40 };
      }
      // Drift a fifth of the way toward the cluster being read.
      return {
        pos: [cx + (p.x - cx) * 0.22, 10.8, cz + (p.z - cz) * 0.22 + 2.2],
        target: [cx + (p.x - cx) * 0.26, 0.3, cz + (p.z - cz) * 0.26],
        fov: 40,
      };
    },
    frame: { x: 0, y: 0 },
  },

  cache: {
    id: "cache",
    code: "0x40",
    block: "L2 CACHE",
    label: "Education",
    accent: "cyan",
    color: ACCENT.cyan,
    pose: () => ({ pos: [0, 11.5, 15], target: [0, 0.3, L2.z], fov: 42 }),
    frame: { x: 0, y: -0.03 },
  },

  registers: {
    id: "registers",
    code: "0x50",
    block: "REGISTER FILE",
    label: "Off-Clock",
    accent: "pink",
    color: ACCENT.pink,
    // The block is 9.3 units wide, so portrait needs the same retreat the
    // arrays do — along the same sight line, roughly two and a half times
    // out, and aimed north of the block so it sits centred under the lift.
    pose: (_f, narrow) => ({
      pos: narrow ? [REG.x, 9.8, REG.z + 16] : [REG.x, 4.6, REG.z + 8.7],
      target: narrow ? [REG.x, 0.7, REG.z - 4] : [REG.x, 0.7, REG.z + 0.3],
      fov: 44,
    }),
    frame: { x: 0, y: -0.17 },
  },

  io: {
    id: "io",
    code: "0x60",
    block: "HOST INTERFACE",
    label: "Contact",
    accent: "yellow",
    color: ACCENT.yellow,
    pose: () => ({
      pos: [0, 4.0, 16],
      target: [0, 0.3, PCIE.z + 0.6],
      fov: 48,
    }),
    frame: { x: 0, y: -0.2 },
  },
};

export const REGION_ORDER: RegionId[] = [
  "host",
  "cache",
  "kernels",
  "memory",
  "sm",
  "registers",
  "io",
];
