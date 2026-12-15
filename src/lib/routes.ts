import { FINGERS, SUBSTRATE } from "./chip";

/**
 * Copper routing on the board, as polylines of (x, z). Drawn into the PCB
 * texture and reused, unchanged, as the paths signal pulses travel along —
 * so the light always runs exactly down a trace.
 */
export type Route = { pts: [number, number][]; pulse: boolean };

export function makeRoutes(): Route[] {
  const out: Route[] = [];
  const sx = SUBSTRATE.w / 2;
  const sz = SUBSTRATE.d / 2;

  // Front: the host bus fans out from the package edge to the edge fingers.
  {
    const n = 40;
    const a = 26 / (n - 1);
    const b = (FINGERS.x1 - FINGERS.x0 - 2) / (n - 1);
    const z1 = sz + 1.2;
    for (let i = 0; i < n; i++) {
      const k = i - (n - 1) / 2;
      const x0 = k * a;
      const xf = k * b;
      const dx = Math.abs(xf - x0);
      out.push({
        pts: [
          [x0, sz - 0.2],
          [x0, z1],
          [xf, z1 + dx],
          [xf, FINGERS.z0 + 0.4],
        ],
        pulse: i % 2 === 0,
      });
    }
  }

  // West and east: power and display buses running off into the dark.
  for (const side of [-1, 1]) {
    const n = 22;
    for (let i = 0; i < n; i++) {
      const z = -8.5 + (17 / (n - 1)) * i;
      const bend = side < 0 ? -6 : 5;
      const xa = side * (sx + 4 + (side < 0 ? 0 : 2));
      out.push({
        pts: [
          [side * (sx - 0.2), z],
          [xa, z],
          [xa + side * Math.abs(bend), z + bend],
          [side * 52, z + bend],
        ],
        pulse: i % 3 === 0,
      });
    }
  }

  // North: a wide bus to the rest of the board.
  {
    const n = 30;
    for (let i = 0; i < n; i++) {
      const x = -12 + (24 / (n - 1)) * i;
      const za = -sz - 5;
      const shift = 7;
      out.push({
        pts: [
          [x, -(sz - 0.2)],
          [x, za],
          [x + shift, za - shift],
          [x + shift, -52],
        ],
        pulse: i % 3 === 1,
      });
    }
  }
  return out;
}
