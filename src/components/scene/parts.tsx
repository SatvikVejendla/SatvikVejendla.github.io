"use client";

import { Edges } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { hash } from "@/lib/anim";
import {
  DIE_D,
  DIE_H,
  DIE_W,
  MEM_CELL,
  MEM_CENTRE_Z,
  MEM_COLS,
  MEM_ROWS,
} from "@/lib/regions";

/** Shared surface treatment for every packaged block on the die. */
export const PACKAGE = {
  color: "#0c1420",
  metalness: 0.86,
  roughness: 0.38,
} as const;

export function useCursor() {
  const over = useCallback(() => {
    document.body.style.cursor = "pointer";
  }, []);
  const out = useCallback(() => {
    document.body.style.cursor = "";
  }, []);
  return { over, out };
}

/**
 * A box with a lit outline — the base vocabulary element of the die.
 * `glow` drives emissive strength so callers can animate focus.
 */
export function Chip({
  size,
  color,
  glow = 0,
  outline = 0.35,
  ...props
}: {
  size: [number, number, number];
  color: string;
  glow?: number;
  outline?: number;
} & React.ComponentProps<"mesh">) {
  return (
    <mesh {...props}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        {...PACKAGE}
        emissive={color}
        emissiveIntensity={glow}
      />
      <Edges
        threshold={15}
        color={color}
        transparent
        opacity={outline}
        toneMapped={false}
      />
    </mesh>
  );
}

/** The die rim: a bright perimeter that reads as the edge of the silicon. */
const MEM_W = MEM_COLS * MEM_CELL.w;
const MEM_D = MEM_ROWS * MEM_CELL.d;
/** Package spans from beyond the memory array to south of the die. */
const PKG_FAR = MEM_CENTRE_Z - MEM_D / 2 - 3.5;
const PKG_NEAR = DIE_D / 2 + 2.5;
const PKG_D = PKG_NEAR - PKG_FAR;
const PKG_Z = (PKG_NEAR + PKG_FAR) / 2;

export function DieRim() {
  const w = DIE_W / 2;
  const d = DIE_D / 2;
  return (
    <group>
      <mesh position-y={-DIE_H / 2}>
        <boxGeometry args={[DIE_W, DIE_H, DIE_D]} />
        <meshStandardMaterial color="#070b12" metalness={0.9} roughness={0.55} />
        <Edges
          threshold={15}
          color="#2b4a6b"
          transparent
          opacity={0.7}
          toneMapped={false}
        />
      </mesh>
      {/* Package substrate, spanning the die and the HBM interposer. */}
      <mesh position={[0, -DIE_H - 0.35, PKG_Z]}>
        <boxGeometry args={[DIE_W + 6, 0.5, PKG_D]} />
        <meshStandardMaterial color="#050810" metalness={0.7} roughness={0.75} />
        <Edges
          threshold={15}
          color="#16324a"
          transparent
          opacity={0.5}
          toneMapped={false}
        />
      </mesh>

      {/* Interposer the memory dies sit on. */}
      <mesh position={[0, -DIE_H + 0.02, MEM_CENTRE_Z]}>
        <boxGeometry args={[MEM_W + 2.6, 0.42, MEM_D + 2.6]} />
        <meshStandardMaterial color="#070c14" metalness={0.85} roughness={0.6} />
        <Edges
          threshold={15}
          color="#2a4664"
          transparent
          opacity={0.6}
          toneMapped={false}
        />
      </mesh>
      {/* Corner fiducials. */}
      {[
        [-w + 1, -d + 1],
        [w - 1, -d + 1],
        [-w + 1, d - 1],
        [w - 1, d - 1],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.03, z]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.26, 0.4, 4]} />
          <meshBasicMaterial color="#2e5f80" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Surface-mount capacitor field. Purely decorative density that makes the
 * empty stretches of substrate read as a real board.
 */
export function CapacitorField({ count = 320 }: { count?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);

  const matrices = useMemo(() => {
    const dummy = new THREE.Object3D();
    const out: THREE.Matrix4[] = [];
    for (let i = 0; i < count; i++) {
      const x = (hash(i * 3.1) - 0.5) * (DIE_W + 5.2);
      const z = PKG_Z + (hash(i * 7.7 + 11) - 0.5) * (PKG_D - 1.5);
      // Keep them off the die and the interposer so they never fight the
      // functional blocks.
      const onDie =
        Math.abs(x) < DIE_W / 2 + 0.4 && Math.abs(z) < DIE_D / 2 + 0.4;
      const onInterposer =
        Math.abs(x) < MEM_W / 2 + 1.8 &&
        Math.abs(z - MEM_CENTRE_Z) < MEM_D / 2 + 1.8;
      if (onDie || onInterposer) continue;
      const rot = hash(i * 2.3) > 0.5 ? Math.PI / 2 : 0;
      const s = 0.5 + hash(i * 5.9) * 0.8;
      dummy.position.set(x, -DIE_H - 0.02, z);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.set(0.34 * s, 0.18, 0.18 * s);
      dummy.updateMatrix();
      out.push(dummy.matrix.clone());
    }
    return out;
  }, [count]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.count = matrices.length;
    mesh.instanceMatrix.needsUpdate = true;
  }, [matrices]);

  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, Math.max(1, matrices.length)]}
      frustumCulled={false}
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#101c2c" metalness={0.6} roughness={0.6} />
    </instancedMesh>
  );
}

/**
 * Bond wires arcing off the die edge into the package. Adds silhouette
 * interest from every camera angle.
 */
export function BondWires() {
  const wires = useMemo(() => {
    const out: THREE.Vector3[][] = [];
    const make = (from: THREE.Vector3, to: THREE.Vector3) => {
      const mid = from
        .clone()
        .lerp(to, 0.5)
        .setY(from.y + 0.85 + hash(out.length * 4.4) * 0.4);
      const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
      out.push(curve.getPoints(14));
    };
    const w = DIE_W / 2;
    const d = DIE_D / 2;
    for (let i = 0; i < 22; i++) {
      const t = (i / 21 - 0.5) * (DIE_W - 2);
      make(
        new THREE.Vector3(t, 0.05, d - 0.2),
        new THREE.Vector3(t * 1.06, -DIE_H - 0.12, d + 1.9),
      );
      make(
        new THREE.Vector3(t, 0.05, -d + 0.2),
        new THREE.Vector3(t * 1.06, -DIE_H - 0.12, -d - 1.9),
      );
    }
    for (let i = 0; i < 16; i++) {
      const t = (i / 15 - 0.5) * (DIE_D - 2);
      make(
        new THREE.Vector3(w - 0.2, 0.05, t),
        new THREE.Vector3(w + 2.2, -DIE_H - 0.12, t * 1.06),
      );
      make(
        new THREE.Vector3(-w + 0.2, 0.05, t),
        new THREE.Vector3(-w - 2.2, -DIE_H - 0.12, t * 1.06),
      );
    }
    return out;
  }, []);

  const geometry = useMemo(() => {
    const pts: number[] = [];
    wires.forEach((line) => {
      for (let i = 0; i < line.length - 1; i++) {
        pts.push(line[i].x, line[i].y, line[i].z);
        pts.push(line[i + 1].x, line[i + 1].y, line[i + 1].z);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [wires]);

  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial
        color="#3d6d92"
        transparent
        opacity={0.35}
        toneMapped={false}
      />
    </lineSegments>
  );
}

/** Slow vertical shimmer so the scene is never fully static. */
export function useIdlePulse(speed = 1, offset = 0) {
  const v = useRef(0);
  useFrame(({ clock }) => {
    v.current = Math.sin(clock.elapsedTime * speed + offset) * 0.5 + 0.5;
  });
  return v;
}
