import {
  ACCENT,
  AccentName,
  EXPERIENCE,
  PROJECTS,
  SKILL_CLUSTERS,
} from "./data";

/**
 * The die floorplan.
 *
 * Everything — the 3D geometry, the camera poses, and the minimap — is derived
 * from these constants so the world never drifts out of sync with the map.
 *
 * Coordinate system: +x is east, +z is south (toward the viewer), y is up.
 * The die occupies x ∈ [-DIE_W/2, DIE_W/2], z ∈ [-DIE_D/2, DIE_D/2].
 */

export const DIE_W = 36;
export const DIE_D = 26;
export const DIE_H = 0.55;

/* --- HBM array (projects) -----------------------------------------
 * Twelve memory dies on their own interposer, north of the compute die —
 * which is where HBM actually lives. Laid out as a grid so the camera can
 * read a whole row at a time from directly overhead.
 * ------------------------------------------------------------------- */
export const MEM_COLS = 3;
export const MEM_ROWS = Math.ceil(PROJECTS.length / MEM_COLS);
export const MEM_CELL = { w: 5.6, d: 4.4 };
/** Row 0 is the row nearest the die; scrolling travels outward. */
export const MEM_Z0 = -17.2;
export const memRowZ = (r: number) => MEM_Z0 - r * MEM_CELL.d;
export const memColX = (c: number) => (c - (MEM_COLS - 1) / 2) * MEM_CELL.w;
export const memRowOf = (i: number) => Math.floor(i / MEM_COLS);
export const memPos = (i: number) => ({
  x: memColX(i % MEM_COLS),
  z: memRowZ(memRowOf(i)),
});
/** Centre of the whole array, for the interposer slab under it. */
export const MEM_CENTRE_Z = (MEM_Z0 + memRowZ(MEM_ROWS - 1)) / 2;

/* --- Warp-scheduler lanes (experience) run east ------------------- */
export const LANE_X0 = 5.6;
export const LANE_X1 = 16.6;
export const LANE_GAP = 1.95;
export const laneZ = (j: number) =>
  (j - (EXPERIENCE.length - 1) / 2) * LANE_GAP - 1.2;

/* --- SM clusters (skills) occupy the south-west quadrant ---------- */
export const SM_ORIGIN = { x: -14.6, z: -5.4 };
export const SM_CELL = { w: 3.9, d: 3.9 };
export const smPos = (i: number) => ({
  x: SM_ORIGIN.x + (i % 3) * SM_CELL.w,
  z: SM_ORIGIN.z + Math.floor(i / 3) * SM_CELL.d,
});

/* --- L2 cache (about) is the centre block ------------------------- */
export const L2 = { x: -0.2, z: -1.8, w: 6.4, d: 8.4 };

/* --- Network-on-chip: the buses that stitch the blocks together --- */
export const MEM_SPINE_Z = -7.9;
export const SM_BUS_Z = -3.45;
export const KERNEL_SPINE_X = 4.4;

/* --- Register file (personal) ------------------------------------- */
export const REG = { x: -6.4, z: 8.2, w: 7.6, d: 3.6 };

/* --- PCIe fingers (contact) along the south edge ------------------ */
export const PCIE = { x: 8.4, z: 10.9, w: 12, d: 2.4 };

export type RegionId =
  | "host"
  | "memory"
  | "kernels"
  | "sm"
  | "cache"
  | "registers"
  | "io";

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
  /** How many focusable items live inside (1 = no lateral dolly). */
  count: number;
  /** Footprint on the die, used by the minimap. */
  rect: { x: number; z: number; w: number; d: number };
  pose: (focus: number) => Pose;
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
    count: 1,
    rect: { x: 0, z: 0, w: DIE_W, d: DIE_D },
    // Low and far, so the die reads as a horizon under the title rather than
    // a slab behind it.
    pose: () => ({ pos: [0.5, 16.5, 42], target: [0, 0, -5.5], fov: 42 }),
    frame: { x: 0, y: -0.24 },
  },

  memory: {
    id: "memory",
    code: "0x10",
    block: "HBM STACKS",
    label: "Projects",
    accent: "purple",
    color: ACCENT.purple,
    count: MEM_ROWS,
    rect: {
      x: 0,
      z: MEM_CENTRE_Z,
      w: MEM_COLS * MEM_CELL.w,
      d: MEM_ROWS * MEM_CELL.d,
    },
    // Straight down over one row of three. Scrolling walks the array outward,
    // so the rows travel down the screen the way a list would.
    pose: (f) => ({
      pos: [0, 17.4, memRowZ(f) + 4.6],
      target: [0, 0.5, memRowZ(f)],
      fov: 42,
    }),
    frame: { x: 0, y: -0.02 },
  },

  kernels: {
    id: "kernels",
    code: "0x20",
    block: "WARP SCHEDULER",
    label: "Experience",
    accent: "orange",
    color: ACCENT.orange,
    count: EXPERIENCE.length,
    rect: {
      x: (LANE_X0 + LANE_X1) / 2,
      z: -1.2,
      w: LANE_X1 - LANE_X0,
      d: EXPERIENCE.length * LANE_GAP,
    },
    pose: (f) => ({
      pos: [2.6, 4.3, laneZ(f) + 7.8],
      target: [11.6, 0.6, laneZ(f)],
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
    count: SKILL_CLUSTERS.length,
    rect: {
      x: SM_ORIGIN.x + SM_CELL.w,
      z: SM_ORIGIN.z + SM_CELL.d / 2,
      w: SM_CELL.w * 3.1,
      d: SM_CELL.d * 2.1,
    },
    // Near top-down: the on-screen skill grid sits directly over the physical
    // 3x2 cluster array, so the overlay and the silicon line up.
    pose: (f) => {
      const p = smPos(f);
      const cx = SM_ORIGIN.x + SM_CELL.w;
      const cz = SM_ORIGIN.z + SM_CELL.d / 2;
      // Drift a third of the way toward the cluster being read.
      // Steep enough that perspective skew stays small and the 3x2 overlay
      // sits square over the 3x2 array.
      return {
        pos: [cx + (p.x - cx) * 0.22, 18.2, cz + (p.z - cz) * 0.22 + 2.8],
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
    label: "About",
    accent: "cyan",
    color: ACCENT.cyan,
    count: 1,
    rect: { x: L2.x, z: L2.z, w: L2.w, d: L2.d },
    pose: () => ({ pos: [-6.4, 10.4, 8.6], target: [0.2, 0.4, -2.2], fov: 42 }),
    frame: { x: 0, y: -0.03 },
  },

  registers: {
    id: "registers",
    code: "0x50",
    block: "REGISTER FILE",
    label: "Off-Clock",
    accent: "pink",
    color: ACCENT.pink,
    count: 1,
    rect: { x: REG.x, z: REG.z, w: REG.w, d: REG.d },
    pose: () => ({ pos: [-13.2, 5.2, 16.4], target: [-6.0, 0.8, 8.2], fov: 44 }),
    frame: { x: 0, y: -0.17 },
  },

  io: {
    id: "io",
    code: "0x60",
    block: "HOST INTERFACE",
    label: "Contact",
    accent: "yellow",
    color: ACCENT.yellow,
    count: 1,
    rect: { x: PCIE.x, z: PCIE.z, w: PCIE.w, d: PCIE.d },
    pose: () => ({ pos: [8.4, 2.5, 19.2], target: [8.8, 0.3, 11.2], fov: 48 }),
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
