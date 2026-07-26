"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { ACCENT, EXPERIENCE, SKILL_CLUSTERS } from "@/lib/data";
import {
  KERNEL_SPINE_X,
  L2,
  LANE_X0,
  MEM_SPINE_Z,
  PCIE,
  REG,
  MEM_CELL,
  MEM_COLS,
  MEM_ROWS,
  SM_BUS_Z,
  laneZ,
  memColX,
  memRowZ,
  smPos,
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
  const l2Right = L2.x + L2.w / 2;
  const l2Left = L2.x - L2.w / 2;

  // host interface → L2
  routes.push(
    route(
      [
        [PCIE.x, PCIE.z],
        [PCIE.x, 4.6],
        [L2.x + 1.4, 4.6],
        [L2.x + 1.4, l2Bottom],
      ],
      ACCENT.yellow,
      1,
    ),
  );

  // memory controller spine across the die, then out to the interposer
  routes.push(
    route(
      [
        [-16.2, MEM_SPINE_Z],
        [16.2, MEM_SPINE_Z],
      ],
      ACCENT.purple,
      1,
    ),
  );
  routes.push(
    route(
      [
        [L2.x, l2Top],
        [L2.x, MEM_SPINE_Z],
      ],
      ACCENT.purple,
      1,
    ),
  );
  // the link off the north edge of the die up to the memory array
  const memBusZ = memRowZ(0) + MEM_CELL.d / 2 + 1.1;
  routes.push(
    route(
      [
        [0, MEM_SPINE_Z],
        [0, memBusZ],
      ],
      ACCENT.purple,
      1,
    ),
  );
  routes.push(
    route(
      [
        [memColX(0), memBusZ],
        [memColX(MEM_COLS - 1), memBusZ],
      ],
      ACCENT.purple,
      1,
    ),
  );
  // one column line running the depth of the array
  for (let c = 0; c < MEM_COLS; c++) {
    routes.push(
      route(
        [
          [memColX(c), memBusZ],
          [memColX(c), memRowZ(MEM_ROWS - 1) - MEM_CELL.d / 2 + 0.4],
        ],
        ACCENT.purple,
        0.7,
      ),
    );
  }

  // SM array bus
  routes.push(
    route(
      [
        [-16.8, SM_BUS_Z],
        [-4.2, SM_BUS_Z],
        [-4.2, -1.8],
        [l2Left, -1.8],
      ],
      ACCENT.green,
      1,
    ),
  );
  SKILL_CLUSTERS.forEach((c, i) => {
    const p = smPos(i);
    const edge = p.z < SM_BUS_Z ? p.z + 1.75 : p.z - 1.75;
    routes.push(
      route(
        [
          [p.x, edge],
          [p.x, SM_BUS_Z],
        ],
        ACCENT[c.accent],
        0.7,
      ),
    );
  });

  // warp scheduler spine + one stub per lane
  routes.push(
    route(
      [
        [l2Right, -1.8],
        [KERNEL_SPINE_X, -1.8],
        [KERNEL_SPINE_X, laneZ(0) - 0.9],
      ],
      ACCENT.orange,
      1,
    ),
  );
  routes.push(
    route(
      [
        [KERNEL_SPINE_X, laneZ(0) - 0.9],
        [KERNEL_SPINE_X, laneZ(EXPERIENCE.length - 1) + 0.9],
      ],
      ACCENT.orange,
      1,
    ),
  );
  EXPERIENCE.forEach((job, i) => {
    routes.push(
      route(
        [
          [KERNEL_SPINE_X, laneZ(i)],
          [LANE_X0 - 1.3, laneZ(i)],
        ],
        ACCENT[job.accent],
        0.7,
      ),
    );
  });

  // register file tap off the south bus
  routes.push(
    route(
      [
        [L2.x - 1.6, l2Bottom],
        [L2.x - 1.6, 5.4],
        [REG.x, 5.4],
        [REG.x, REG.z - REG.d / 2],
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
