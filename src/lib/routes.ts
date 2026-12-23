import {
  CHOKE,
  DRMOS,
  FINGERS,
  MEM,
  MEM_N,
  PCB,
  PORT,
  QFP,
  SUBSTRATE,
  memCentre,
  phaseX,
  type Group,
} from "./chip";

/**
 * Copper routing on the board, as polylines of (x, z). Drawn into the PCB
 * texture and reused, unchanged, as the paths signal pulses travel along, so
 * the light always runs exactly down a trace. Each route belongs to a room
 * and to one item in it, which is how selecting a role lights its own lanes.
 */
export type Route = { pts: [number, number][]; pulse: boolean; group: Group | null; index: number };

const SX = SUBSTRATE.w / 2;
const SZ = SUBSTRATE.d / 2;

export function makeRoutes(): Route[] {
  const out: Route[] = [];
  const add = (pts: [number, number][], group: Group | null, index = -1, pulse = true) =>
    out.push({ pts, group, index, pulse });

  // South: the host bus fans out from the package to the edge fingers.
  {
    const n = 44;
    const a = 26 / (n - 1);
    const fx0 = FINGERS.x0 + 1;
    const fx1 = FINGERS.x1 - 1;
    const fc = (fx0 + fx1) / 2;
    const b = (fx1 - fx0) / (n - 1);
    const z1 = SZ + 1.4;
    for (let i = 0; i < n; i++) {
      const k = i - (n - 1) / 2;
      const x0 = k * a;
      const xf = fc + k * b;
      const dx = Math.abs(xf - x0);
      const zb = Math.min(z1 + dx, FINGERS.z0 - 1.2);
      add([[x0, SZ - 0.2], [x0, z1], [x0 + Math.sign(xf - x0) * (zb - z1), zb], [xf, zb], [xf, FINGERS.z0 + 0.4]], "contact", 0, i % 2 === 0);
    }
  }

  // North: each power phase feeds the package through its own lanes.
  for (let i = 0; i < 7; i++) {
    const px = phaseX(i);
    const sx = 12 - i * 4; // where the phase lands on the package edge
    for (let k = -1; k <= 1; k++) {
      const x0 = px + k * 0.55;
      const x1 = sx + k * 0.55;
      const zTop = DRMOS.z + DRMOS.s / 2 + 0.2;
      const za = -16.4 - k * 0.5 * Math.sign(x1 - x0);
      add([[x0, zTop], [x0, za], [x1, za + 3.4], [x1, -SZ + 0.2]], "work", i, k === 0);
    }
    // Choke to its power stage.
    add([[px, CHOKE.z + CHOKE.s / 2], [px, DRMOS.z - DRMOS.s / 2]], "work", i, false);
  }

  // East: a memory channel to every chip, staggered so the lanes never cross.
  for (let i = 0; i < MEM_N; i++) {
    const c = memCentre(i);
    const col = i % 3;
    const row = Math.floor(i / 3);
    for (let k = -1; k <= 1; k++) {
      const zs = -9.4 + i * 1.3 + k * 0.34;
      const xa = SX + 2.5 + (MEM_N - 1 - i) * 0.46 + k * 0.34;
      const zc = c.z + k * 0.5 + (col === 0 ? 0 : (col - 1.5) * 0.3);
      add(
        [[SX - 0.2, zs], [xa, zs], [xa, zc], [c.x - MEM.w / 2 + (col ? 0.2 : 0), zc], ...(col ? ([[c.x, zc]] as [number, number][]) : [])],
        "projects",
        i,
        k === 0 || row === 0,
      );
    }
  }

  // West: the boot ROMs, then the display lanes running out to the bracket.
  QFP.z.forEach((z, i) => {
    for (let k = 0; k < 6; k++) {
      const zs = (i === 0 ? -8.6 : 2.6) + k * 0.5;
      const zc = z - 1.4 + k * 0.56;
      const xa = -SX - 2.5 - (i === 0 ? k : 5 - k) * 0.45;
      add([[-SX + 0.2, zs], [xa, zs], [xa - Math.abs(zc - zs), zc], [QFP.x + QFP.s / 2 + 0.6, zc]], "education", i, k % 2 === 0);
    }
  });
  PORT.z.forEach((z, i) => {
    for (let k = 0; k < 4; k++) {
      const zs = (i < 2 ? -10.2 : 5.6) + (i % 2) * 1.8 + k * 0.4;
      const lane = i < 2 ? -14 - i * 2.2 - k * 0.5 : 10.5 + (i - 2) * 2.2 + k * 0.5;
      const xa = -SX - 1.2 - k * 0.45 - (i % 2) * 2;
      const zp = z - 1.2 + k * 0.8;
      add(
        [[-SX + 0.2, zs], [xa, zs], [xa, lane], [QFP.x - QFP.s / 2 - 2.5 - k * 0.5, lane], [QFP.x - QFP.s / 2 - 5.5 - k * 0.5, zp], [PORT.x1 + 0.4, zp]],
        "life",
        i,
        k % 2 === 1,
      );
    }
  });

  // Decorative buses running off toward the corners.
  for (let i = 0; i < 18; i++) {
    const z = -34 + i * 0.7;
    add([[PCB.x0 + 4, z], [-36, z], [-36 + (34 + z) * 0.2, z + 6]], null, -1, false);
    const x = 30 + i * 0.7;
    add([[x, PCB.z1 - 3], [x, 22.5], [x - 4, 18.5]], null, -1, false);
  }
  return out;
}
