"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { ACCENT } from "@/lib/data";
import {
  KERNEL_SPINE_X,
  L2,
  MEM_BUS_Z,
  MEM_CELL,
  MEM_COLS,
  MEM_ROWS,
  PCIE,
  REG,
  SM_BUS_Z,
  SM_ORIGIN,
  SM_RISER_X,
  laneZ,
  memColX,
  memRowZ,
} from "@/lib/regions";

/**
 * The network-on-chip: static etched copper linking the blocks.
 *
 * This used to carry animated packets. It doesn't any more — the die reads as
 * a fabricated object, and the only motion on screen is the camera.
 */

type Pt = [number, number];

/** Replace interior corners with 45° chamfers, the way a real router does. */
function chamfer(pts: Pt[], r: number): Pt[] {
  if (pts.length < 3) return pts;
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, pz] = pts[i];
    const [ax, az] = pts[i - 1];
    const [bx, bz] = pts[i + 1];
    const la = Math.hypot(ax - px, az - pz);
    const lb = Math.hypot(bx - px, bz - pz);
    if (la < 1e-4 || lb < 1e-4) continue;
    const ca = Math.min(r, la / 2);
    const cb = Math.min(r, lb / 2);
    out.push([px + ((ax - px) / la) * ca, pz + ((az - pz) / la) * ca]);
    out.push([px + ((bx - px) / lb) * cb, pz + ((bz - pz) / lb) * cb]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

type Route = { pts: Pt[]; color: THREE.Color; weight: number };

const route = (raw: Pt[], color: string, weight = 1): Route => ({
  pts: chamfer(raw, 0.55),
  color: new THREE.Color(color),
  weight,
});

function buildRoutes(): Route[] {
  const routes: Route[] = [];
  const l2Top = L2.z - L2.d / 2;
  const l2Bottom = L2.z + L2.d / 2;

  // --- host interface → L2 -----------------------------------------
  routes.push(
    route(
      [
        [0, PCIE.z - PCIE.d / 2],
        [0, l2Bottom],
      ],
      ACCENT.yellow,
      1,
    ),
  );
  routes.push(
    route(
      [
        [-L2.w / 2 + 3, l2Bottom],
        [L2.w / 2 - 3, l2Bottom],
      ],
      ACCENT.yellow,
      0.7,
    ),
  );

  // --- memory array: a bus in the gutter, one line per column -------
  routes.push(
    route(
      [
        [memColX(0), MEM_BUS_Z],
        [memColX(MEM_COLS - 1), MEM_BUS_Z],
      ],
      ACCENT.purple,
      1,
    ),
  );
  routes.push(
    route(
      [
        [0, MEM_BUS_Z],
        [0, l2Top],
      ],
      ACCENT.purple,
      1,
    ),
  );
  for (let c = 0; c < MEM_COLS; c++) {
    routes.push(
      route(
        [
          [memColX(c), MEM_BUS_Z],
          [memColX(c), memRowZ(MEM_ROWS - 1) - MEM_CELL.d / 2 + 0.3],
        ],
        ACCENT.purple,
        0.7,
      ),
    );
  }

  // --- SM array: a bus threaded between the two cluster rows --------
  routes.push(
    route(
      [
        [SM_ORIGIN.x - 1.9, SM_BUS_Z],
        [SM_RISER_X, SM_BUS_Z],
        [SM_RISER_X, l2Top],
      ],
      ACCENT.green,
      1,
    ),
  );

  // --- warp scheduler: the towers all tap one spine -----------------
  routes.push(
    route(
      [
        [KERNEL_SPINE_X, laneZ(0) - 0.8],
        [KERNEL_SPINE_X, l2Top],
      ],
      ACCENT.orange,
      1,
    ),
  );

  // --- register file taps L2 directly ------------------------------
  routes.push(
    route(
      [
        [REG.x, REG.z + REG.d / 2],
        [REG.x, l2Top],
      ],
      ACCENT.pink,
      1,
    ),
  );

  return routes;
}

export function Interconnect() {
  const geometry = useMemo(() => {
    const routes = buildRoutes();
    const pos: number[] = [];
    const col: number[] = [];
    routes.forEach((r) => {
      const c = r.color;
      const k = 0.4 * r.weight;
      for (let i = 0; i < r.pts.length - 1; i++) {
        pos.push(r.pts[i][0], 0.045, r.pts[i][1]);
        pos.push(r.pts[i + 1][0], 0.045, r.pts[i + 1][1]);
        for (let n = 0; n < 2; n++) col.push(c.r * k, c.g * k, c.b * k);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    return g;
  }, []);

  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial
        vertexColors
        transparent
        opacity={0.6}
        toneMapped={false}
      />
    </lineSegments>
  );
}
