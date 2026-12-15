"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  DIE,
  DIE_D,
  DIE_W,
  FINGERS,
  HBM,
  HBM_X,
  HBM_Z,
  INTERPOSER,
  PCB,
  SUBSTRATE,
} from "@/lib/chip";
import type { Textures } from "./textures";

/**
 * Everything that never changes: board, package, die, memory, passives.
 * Materials are physically based and lit by the studio environment in
 * Scene.tsx; the look comes from reflections, not from coloured geometry.
 */

function Instances({
  geometry,
  material,
  matrices,
  castShadow = true,
}: {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  matrices: THREE.Matrix4[];
  castShadow?: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    matrices.forEach((mx, i) => m.setMatrixAt(i, mx));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [matrices]);
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, matrices.length]}
      castShadow={castShadow}
      receiveShadow
    />
  );
}

const mat = (x: number, y: number, z: number, ry = 0) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry),
    new THREE.Vector3(1, 1, 1),
  );

function hash(n: number) {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

/** Decoupling capacitors ringing the interposer on the substrate. */
function Passives() {
  const { body, caps, bodyGeo, capGeo, bodyMat, capMat } = useMemo(() => {
    const body: THREE.Matrix4[] = [];
    const caps: THREE.Matrix4[] = [];
    const L = 0.46;
    const add = (x: number, z: number, along: "x" | "z") => {
      const ry = along === "x" ? 0 : Math.PI / 2;
      const y = SUBSTRATE.y1 + 0.13;
      body.push(mat(x, y, z, ry));
      const dx = along === "x" ? L / 2 : 0;
      const dz = along === "z" ? L / 2 : 0;
      caps.push(mat(x - dx, y, z - dz, ry), mat(x + dx, y, z + dz, ry));
    };
    let n = 0;
    for (const zs of [-1, 1])
      for (const row of [8.35, 9.25])
        for (let x = -12.4; x <= 12.4; x += 0.8) {
          if (hash(++n) < 0.18) continue;
          add(x, zs * row, "x");
        }
    for (const xs of [-1, 1])
      for (const col of [13.45, 14.2])
        for (let z = -6.6; z <= 6.6; z += 0.78) {
          if (hash(++n) < 0.18) continue;
          add(xs * col, z, "z");
        }
    return {
      body,
      caps,
      bodyGeo: new THREE.BoxGeometry(L - 0.1, 0.24, 0.24),
      capGeo: new THREE.BoxGeometry(0.1, 0.26, 0.26),
      bodyMat: new THREE.MeshStandardMaterial({ color: "#6e5a43", roughness: 0.55 }),
      capMat: new THREE.MeshStandardMaterial({ color: "#c9ccd2", metalness: 1, roughness: 0.25 }),
    };
  }, []);
  return (
    <>
      <Instances geometry={bodyGeo} material={bodyMat} matrices={body} />
      <Instances geometry={capGeo} material={capMat} matrices={caps} />
    </>
  );
}

/** Gold edge fingers along the front of the board. */
function Fingers() {
  const { geo, material, matrices } = useMemo(() => {
    const matrices: THREE.Matrix4[] = [];
    const zc = (FINGERS.z0 + FINGERS.z1) / 2;
    for (let x = FINGERS.x0; x <= FINGERS.x1 + 1e-6; x += FINGERS.pitch) {
      if (x > -11.6 && x < -10.4) continue; // keying notch
      matrices.push(mat(x, PCB.top + 0.012, zc));
    }
    return {
      geo: new THREE.BoxGeometry(FINGERS.w, 0.024, FINGERS.z1 - FINGERS.z0),
      material: new THREE.MeshStandardMaterial({
        color: "#e2b866",
        metalness: 1,
        roughness: 0.2,
      }),
      matrices,
    };
  }, []);
  return <Instances geometry={geo} material={material} matrices={matrices} castShadow={false} />;
}

/** Power stage behind the package: a row of chokes and their capacitors. */
function PowerStage() {
  const { chokes, cgeo, cmat, caps, kgeo, kmat } = useMemo(() => {
    const chokes: THREE.Matrix4[] = [];
    const caps: THREE.Matrix4[] = [];
    for (let i = 0; i < 9; i++) {
      const x = -13 + i * 3.25;
      chokes.push(mat(x, 0.55, -19));
      caps.push(mat(x - 0.6, 0.7, -22.2), mat(x + 0.6, 0.7, -22.2));
    }
    return {
      chokes,
      cgeo: new THREE.BoxGeometry(2.2, 1.1, 2.2),
      cmat: new THREE.MeshStandardMaterial({ color: "#1a1b1f", metalness: 0.4, roughness: 0.42 }),
      caps,
      kgeo: new THREE.CylinderGeometry(0.42, 0.42, 1.4, 24),
      kmat: new THREE.MeshStandardMaterial({ color: "#2a2c31", metalness: 0.8, roughness: 0.3 }),
    };
  }, []);
  return (
    <>
      <Instances geometry={cgeo} material={cmat} matrices={chokes} />
      <Instances geometry={kgeo} material={kmat} matrices={caps} />
    </>
  );
}

export function Package({ tex }: { tex: Textures }) {
  const m = useMemo(() => {
    const dark = new THREE.MeshStandardMaterial({ color: "#07080a", roughness: 0.8 });
    const pcbTop = new THREE.MeshStandardMaterial({
      map: tex.pcb,
      roughness: 0.62,
      metalness: 0.15,
    });
    const substrateTop = new THREE.MeshStandardMaterial({
      map: tex.substrate,
      roughness: 0.5,
      metalness: 0.1,
    });
    const substrateSide = new THREE.MeshStandardMaterial({ color: "#1b201c", roughness: 0.6 });
    const interposer = new THREE.MeshPhysicalMaterial({
      color: "#4a4e57",
      metalness: 0.9,
      roughness: 0.28,
    });
    const dieSide = new THREE.MeshStandardMaterial({
      color: "#121318",
      metalness: 0.7,
      roughness: 0.3,
    });
    const dieTop = new THREE.MeshPhysicalMaterial({
      map: tex.dieAlbedo,
      color: "#ffffff",
      metalness: 0.2,
      roughness: 0.34,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      iridescence: 0.75,
      iridescenceIOR: 1.6,
      iridescenceThicknessMap: tex.film,
      iridescenceThicknessRange: [260, 560],
    });
    const hbmTop = new THREE.MeshPhysicalMaterial({
      map: tex.hbmTop,
      metalness: 0.5,
      roughness: 0.32,
      clearcoat: 0.7,
      clearcoatRoughness: 0.2,
      iridescence: 0.45,
      iridescenceIOR: 1.5,
      iridescenceThicknessMap: tex.hbmFilm,
      iridescenceThicknessRange: [260, 560],
    });
    const hbmSide = new THREE.MeshStandardMaterial({
      map: tex.hbmSide,
      metalness: 0.6,
      roughness: 0.35,
    });
    const underfill = new THREE.MeshStandardMaterial({ color: "#0b0c0d", roughness: 0.9 });
    return {
      dark,
      pcbTop,
      substrateTop,
      substrateSide,
      interposer,
      dieSide,
      dieTop,
      hbmTop,
      hbmSide,
      underfill,
    };
  }, [tex]);

  // Box face order: +x, -x, +y, -y, +z, -z.
  const pcbMats = [m.dark, m.dark, m.pcbTop, m.dark, m.dark, m.dark];
  const subMats = [
    m.substrateSide,
    m.substrateSide,
    m.substrateTop,
    m.substrateSide,
    m.substrateSide,
    m.substrateSide,
  ];

  const pcbW = PCB.x1 - PCB.x0;
  const pcbD = PCB.z1 - PCB.z0;
  const dieH = DIE.y1 - DIE.y0;
  const hbmH = HBM.y1 - HBM.y0;

  return (
    <group>
      {/* Board */}
      <mesh
        position={[(PCB.x0 + PCB.x1) / 2, PCB.top - PCB.thick / 2, (PCB.z0 + PCB.z1) / 2]}
        material={pcbMats}
        receiveShadow
      >
        <boxGeometry args={[pcbW, PCB.thick, pcbD]} />
      </mesh>
      <Fingers />
      <PowerStage />

      {/* Package substrate */}
      <mesh position={[0, SUBSTRATE.y1 / 2, 0]} material={subMats} castShadow receiveShadow>
        <boxGeometry args={[SUBSTRATE.w, SUBSTRATE.y1 - SUBSTRATE.y0, SUBSTRATE.d]} />
      </mesh>
      <Passives />

      {/* Silicon interposer */}
      <mesh
        position={[0, (INTERPOSER.y0 + INTERPOSER.y1) / 2, 0]}
        material={m.interposer}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[INTERPOSER.w, INTERPOSER.y1 - INTERPOSER.y0, INTERPOSER.d]} />
      </mesh>

      {/* Die: underfill fillet, body, and the patterned top */}
      <mesh position={[0, DIE.y0 + 0.05, 0]} material={m.underfill}>
        <boxGeometry args={[DIE_W + 0.36, 0.1, DIE_D + 0.36]} />
      </mesh>
      <mesh position={[0, DIE.y0 + dieH / 2, 0]} material={m.dieSide} castShadow receiveShadow>
        <boxGeometry args={[DIE_W, dieH, DIE_D]} />
      </mesh>
      <mesh
        position={[0, DIE.y1 + 0.001, 0]}
        rotation-x={-Math.PI / 2}
        material={m.dieTop}
        receiveShadow
      >
        <planeGeometry args={[DIE_W, DIE_D]} />
      </mesh>

      {/* HBM stacks */}
      {[-1, 1].flatMap((side) =>
        HBM_Z.map((z) => (
          <group key={`${side}${z}`} position={[side * HBM_X, 0, z]}>
            <mesh position={[0, HBM.y0 + 0.05, 0]} material={m.underfill}>
              <boxGeometry args={[HBM.w + 0.28, 0.1, HBM.d + 0.28]} />
            </mesh>
            <mesh
              position={[0, HBM.y0 + hbmH / 2, 0]}
              material={m.hbmSide}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[HBM.w, hbmH, HBM.d]} />
            </mesh>
            <mesh
              position={[0, HBM.y1 + 0.001, 0]}
              rotation-x={-Math.PI / 2}
              material={m.hbmTop}
              receiveShadow
            >
              <planeGeometry args={[HBM.w, HBM.d]} />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
}
