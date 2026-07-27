"use client";

import { Edges } from "@react-three/drei";
import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { hash } from "@/lib/anim";
import { DIE_CZ, DIE_D, DIE_H, DIE_W } from "@/lib/regions";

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
const PKG_W = DIE_W + 4.5;
const PKG_D = DIE_D + 4.5;

export function DieRim() {
  const w = DIE_W / 2;
  const d = DIE_D / 2;
  return (
    <group position-z={DIE_CZ}>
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

      {/* Package substrate the die is mounted on. */}
      <mesh position-y={-DIE_H - 0.32}>
        <boxGeometry args={[PKG_W, 0.46, PKG_D]} />
        <meshStandardMaterial color="#050810" metalness={0.7} roughness={0.75} />
        <Edges
          threshold={15}
          color="#16324a"
          transparent
          opacity={0.5}
          toneMapped={false}
        />
      </mesh>

      {/* Corner fiducials. */}
      {[
        [-w + 0.8, -d + 0.8],
        [w - 0.8, -d + 0.8],
        [-w + 0.8, d - 0.8],
        [w - 0.8, d - 0.8],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.03, z]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.22, 0.34, 4]} />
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
export function CapacitorField({ count = 260 }: { count?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);

  const matrices = useMemo(() => {
    const dummy = new THREE.Object3D();
    const out: THREE.Matrix4[] = [];
    for (let i = 0; i < count; i++) {
      const x = (hash(i * 3.1) - 0.5) * (PKG_W - 0.8);
      const z = DIE_CZ + (hash(i * 7.7 + 11) - 0.5) * (PKG_D - 0.8);
      // Only the package ring around the die; never on the blocks themselves.
      const onDie =
        Math.abs(x) < DIE_W / 2 + 0.3 &&
        Math.abs(z - DIE_CZ) < DIE_D / 2 + 0.3;
      if (onDie) continue;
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
        .setY(from.y + 0.6 + hash(out.length * 4.4) * 0.3);
      const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
      out.push(curve.getPoints(14));
    };
    const w = DIE_W / 2;
    const d = DIE_D / 2;
    const reach = 1.7;
    for (let i = 0; i < 26; i++) {
      const t = (i / 25 - 0.5) * (DIE_W - 1.6);
      make(
        new THREE.Vector3(t, 0.05, DIE_CZ + d - 0.15),
        new THREE.Vector3(t, -DIE_H - 0.1, DIE_CZ + d + reach),
      );
      make(
        new THREE.Vector3(t, 0.05, DIE_CZ - d + 0.15),
        new THREE.Vector3(t, -DIE_H - 0.1, DIE_CZ - d - reach),
      );
    }
    for (let i = 0; i < 16; i++) {
      const t = DIE_CZ + (i / 15 - 0.5) * (DIE_D - 1.6);
      make(
        new THREE.Vector3(w - 0.15, 0.05, t),
        new THREE.Vector3(w + reach, -DIE_H - 0.1, t),
      );
      make(
        new THREE.Vector3(-w + 0.15, 0.05, t),
        new THREE.Vector3(-w - reach, -DIE_H - 0.1, t),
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
