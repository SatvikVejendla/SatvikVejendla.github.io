"use client";

import { useFrame } from "@react-three/fiber";
import { type ReactNode, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  BRACKET,
  CHOKE,
  DIE,
  DIE_D,
  DIE_W,
  DRMOS,
  FINGERS,
  HBM,
  HBM_X,
  HBM_Z,
  INTERPOSER,
  MEM,
  PCB,
  PORT,
  QFP,
  SUBSTRATE,
  VCAP,
  memCentre,
  phaseX,
  type Group,
} from "@/lib/chip";
import { damp, hash } from "@/lib/anim";
import { END, height, power } from "@/lib/power";
import { useApp } from "@/lib/store";
import { VIEWS } from "@/lib/views";
import { atlasUV, logoUV, uvRect, type Textures } from "./textures";

/**
 * Everything that never moves: the board and every part on it. Materials are
 * physically based and lit by the studio environment in Scene.tsx; the look
 * comes from reflections, not from coloured geometry.
 */

/** Which part something comes down with, in the power-on. */
type With = readonly [group: Group, index: number];

/** Holds a part, and brings it down onto the board when its turn comes. */
function Part({ of: [group, index], children }: { of: With; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const down = useRef(false);
  useFrame(() => {
    const g = ref.current;
    if (!g || down.current) return;
    const up = height(group, index);
    g.visible = up !== null;
    // Ports slot in from the side, through the bracket.
    if (group === "life") g.position.x = -(up ?? 0);
    else g.position.y = up ?? 0;
    down.current = power.t >= END;
  });
  return <group ref={ref}>{children}</group>;
}

const GONE = new THREE.Matrix4().makeScale(0, 0, 0);
const MOVED = new THREE.Matrix4();

function Instances({
  geometry,
  material,
  matrices,
  castShadow = true,
  parts,
}: {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  matrices: THREE.Matrix4[];
  castShadow?: boolean;
  /** The part each one comes down with, for those that do. */
  parts?: With[];
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const down = useRef(!parts);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    matrices.forEach((mx, i) => m.setMatrixAt(i, mx));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [matrices]);
  useFrame(() => {
    const m = ref.current;
    if (!m || !parts || down.current) return;
    matrices.forEach((mx, i) => {
      const up = height(...parts[i]);
      if (up === null) return m.setMatrixAt(i, GONE);
      MOVED.copy(mx).elements[13] += up;
      m.setMatrixAt(i, MOVED);
    });
    m.instanceMatrix.needsUpdate = true;
    down.current = power.t >= END;
  });
  return <instancedMesh ref={ref} args={[geometry, material, matrices.length]} castShadow={castShadow} receiveShadow />;
}

const Y = new THREE.Vector3(0, 1, 0);
const mat = (x: number, y: number, z: number, ry = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromAxisAngle(Y, ry),
    new THREE.Vector3(sx, sy, sz),
  );

/** A flat top surface showing one cell of a marking atlas. */
function Top({
  x,
  z,
  y,
  w,
  d,
  uv,
  material,
}: {
  x: number;
  z: number;
  y: number;
  w: number;
  d: number;
  uv: [number, number, number, number];
  material: THREE.Material;
}) {
  const geo = useMemo(() => uvRect(new THREE.PlaneGeometry(w, d), uv), [w, d, uv]);
  return <mesh geometry={geo} material={material} position={[x, y + 0.002, z]} rotation-x={-Math.PI / 2} receiveShadow />;
}

/* ------------------------------------------------------------------ */

/** 0402 / 0603 capacitors: two metal end caps on a ceramic body. */
function useCaps() {
  return useMemo(
    () => ({
      bodyGeo: new THREE.BoxGeometry(0.36, 0.24, 0.24),
      capGeo: new THREE.BoxGeometry(0.1, 0.26, 0.26),
      bodyMat: new THREE.MeshStandardMaterial({ color: "#6e5a43", roughness: 0.55 }),
      capMat: new THREE.MeshStandardMaterial({ color: "#c9ccd2", metalness: 1, roughness: 0.25 }),
    }),
    [],
  );
}

function Passives() {
  const k = useCaps();
  const { body, caps, bodyOf, capsOf } = useMemo(() => {
    const body: THREE.Matrix4[] = [];
    const caps: THREE.Matrix4[] = [];
    const bodyOf: With[] = [];
    const capsOf: With[] = [];
    const add = (x: number, y: number, z: number, along: "x" | "z", of: With) => {
      bodyOf.push(of);
      capsOf.push(of, of);
      const ry = along === "x" ? 0 : Math.PI / 2;
      body.push(mat(x, y + 0.13, z, ry));
      const dx = along === "x" ? 0.23 : 0;
      const dz = along === "z" ? 0.23 : 0;
      caps.push(mat(x - dx, y + 0.13, z - dz, ry), mat(x + dx, y + 0.13, z + dz, ry));
    };
    let n = 0;
    // Decoupling ring on the package substrate.
    for (const zs of [-1, 1])
      for (const row of [8.35, 9.25])
        for (let x = -12.4; x <= 12.4; x += 0.8) if (hash(++n) > 0.18) add(x, SUBSTRATE.y1, zs * row, "x", ["skills", 0]);
    for (const xs of [-1, 1])
      for (const col of [13.45, 14.2])
        for (let z = -6.6; z <= 6.6; z += 0.78) if (hash(++n) > 0.18) add(xs * col, SUBSTRATE.y1, z, "z", ["skills", 0]);
    // A pair beside every memory chip.
    for (let i = 0; i < 12; i++) {
      const c = memCentre(i);
      for (let j = 0; j < 4; j++) add(c.x + MEM.w / 2 + 0.7, 0, c.z - 1.6 + j * 1.05, "z", ["projects", i]);
    }
    // Under the board's back half, around the ROMs and the power stage.
    for (let i = 0; i < 7; i++) {
      const x = phaseX(i);
      for (let j = 0; j < 3; j++) add(x - 1.2 + j * 1.2, 0, DRMOS.z + DRMOS.s / 2 + 1.0, "x", ["work", i]);
    }
    QFP.z.forEach((z, i) => {
      for (let j = 0; j < 5; j++) add(QFP.x - QFP.s / 2 - 2.0, 0, z - 2 + j, "z", ["education", i]);
    });
    return { body, caps, bodyOf, capsOf };
  }, []);
  return (
    <>
      <Instances geometry={k.bodyGeo} material={k.bodyMat} matrices={body} parts={bodyOf} />
      <Instances geometry={k.capGeo} material={k.capMat} matrices={caps} parts={capsOf} />
    </>
  );
}

/** Gold edge fingers along the front of the board. */
function Fingers() {
  const { geo, material, matrices } = useMemo(() => {
    const matrices: THREE.Matrix4[] = [];
    const zc = (FINGERS.z0 + FINGERS.z1) / 2;
    for (let x = FINGERS.x0; x <= FINGERS.x1 + 1e-6; x += FINGERS.pitch) {
      if (x > FINGERS.notch[0] && x < FINGERS.notch[1]) continue;
      matrices.push(mat(x, PCB.top + 0.012, zc));
    }
    return {
      geo: new THREE.BoxGeometry(FINGERS.w, 0.024, FINGERS.z1 - FINGERS.z0),
      material: new THREE.MeshStandardMaterial({ color: "#e2b866", metalness: 1, roughness: 0.2 }),
      matrices,
    };
  }, []);
  return <Instances geometry={geo} material={material} matrices={matrices} castShadow={false} />;
}

type Spot = readonly [number, number, number];

const PHASE_SPOTS: Spot[] = Array.from({ length: 7 }, (_, i) => [phaseX(i), DRMOS.h + 0.01, DRMOS.z]);
/** Upper middle of each ROM, clear of the degree and dates below. */
const ROM_SPOTS: Spot[] = QFP.z.map((z) => [QFP.x, QFP.h + 0.02, z - QFP.s * 0.14]);

/**
 * A logo tile on each part of a room: dim on the board, lit with what it
 * stands for. Drawn after the heat layer, whose paint would cover it. With a
 * `litMap`, the tile fades over to that one when lit.
 */
function Marks({ map, litMap, room, spots, size }: { map: THREE.Texture; litMap?: THREE.Texture; room: "work" | "education"; spots: Spot[]; size: number }) {
  const chips = useMemo(
    () =>
      spots.map((at, i) => ({
        at,
        geo: uvRect(new THREE.PlaneGeometry(size, size), logoUV(i, spots.length)),
        mat: new THREE.MeshStandardMaterial({ map, metalness: 0.1, roughness: 0.6, transparent: true }),
        litMat: litMap ? new THREE.MeshStandardMaterial({ map: litMap, metalness: 0.1, roughness: 0.6, transparent: true, opacity: 0 }) : null,
        lit: 0,
      })),
    [map, litMap, spots, size],
  );
  useFrame((_, delta) => {
    const s = useApp.getState();
    const open = VIEWS[s.view].id === room;
    const sel = room === "work" ? s.job : s.school;
    chips.forEach((c, i) => {
      c.lit = damp(c.lit, open && sel === i ? 1 : 0, 9, Math.min(delta, 0.05));
      // White tiles sit just under the bloom threshold when lit, or they haze over.
      c.mat.color.setScalar(0.48 + 0.2 * c.lit);
      if (!c.litMat) return;
      c.litMat.color.copy(c.mat.color);
      c.litMat.opacity = c.lit;
      c.mat.opacity = 1 - c.lit;
    });
  });
  return chips.map((c, i) => (
    <Part key={i} of={[room, i]}>
      <group position={c.at} rotation-x={-Math.PI / 2}>
        <mesh geometry={c.geo} material={c.mat} renderOrder={3} receiveShadow />
        {c.litMat && <mesh geometry={c.geo} material={c.litMat} renderOrder={3.1} receiveShadow />}
      </group>
    </Part>
  ));
}

const PHASES: With[] = Array.from({ length: 7 }, (_, i) => ["work", i]);
const PHASE_PAIRS: With[] = PHASES.flatMap((p) => [p, p]);

/** The power stage: a choke, a power stage IC and bulk capacitors per phase. */
function PowerStage({ tex }: { tex: Textures }) {
  const m = useMemo(
    () => ({
      chokeGeo: new THREE.BoxGeometry(CHOKE.s, CHOKE.h, CHOKE.s),
      chokeSide: new THREE.MeshStandardMaterial({ color: "#17181b", metalness: 0.35, roughness: 0.5 }),
      chokeTop: new THREE.MeshStandardMaterial({ map: tex.choke, metalness: 0.2, roughness: 0.62 }),
      fetGeo: new THREE.BoxGeometry(DRMOS.s, DRMOS.h, DRMOS.s),
      fetMat: new THREE.MeshStandardMaterial({ color: "#121316", metalness: 0.3, roughness: 0.4 }),
      capGeo: new THREE.CylinderGeometry(VCAP.r, VCAP.r, VCAP.h, 28),
      capMat: new THREE.MeshStandardMaterial({ color: "#2b2d33", metalness: 0.85, roughness: 0.28 }),
      capTopGeo: new THREE.CircleGeometry(VCAP.r * 0.92, 28),
      capTopMat: new THREE.MeshStandardMaterial({ color: "#9aa0a8", metalness: 1, roughness: 0.3 }),
    }),
    [tex],
  );
  const { fets, caps, capTops } = useMemo(() => {
    const fets: THREE.Matrix4[] = [];
    const caps: THREE.Matrix4[] = [];
    const capTops: THREE.Matrix4[] = [];
    for (let i = 0; i < 7; i++) {
      const x = phaseX(i);
      fets.push(mat(x, DRMOS.h / 2, DRMOS.z));
      for (const dx of [-1.5, 1.5]) {
        caps.push(mat(x + dx, VCAP.h / 2, VCAP.z));
        capTops.push(
          new THREE.Matrix4().compose(
            new THREE.Vector3(x + dx, VCAP.h + 0.002, VCAP.z),
            new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2),
            new THREE.Vector3(1, 1, 1),
          ),
        );
      }
    }
    return { fets, caps, capTops };
  }, []);
  const side = [m.chokeSide, m.chokeSide, m.chokeSide, m.chokeSide, m.chokeSide, m.chokeSide];
  return (
    <>
      {Array.from({ length: 7 }, (_, i) => (
        <Part key={i} of={["work", i]}>
          <mesh geometry={m.chokeGeo} material={side} position={[phaseX(i), CHOKE.h / 2, CHOKE.z]} castShadow receiveShadow />
          <Top x={phaseX(i)} z={CHOKE.z} y={CHOKE.h} w={CHOKE.s} d={CHOKE.s} uv={atlasUV("choke", i)} material={m.chokeTop} />
        </Part>
      ))}
      <Instances geometry={m.fetGeo} material={m.fetMat} matrices={fets} parts={PHASES} />
      <Marks map={tex.logos} room="work" spots={PHASE_SPOTS} size={DRMOS.s * 0.88} />
      <Instances geometry={m.capGeo} material={m.capMat} matrices={caps} parts={PHASE_PAIRS} />
      <Instances geometry={m.capTopGeo} material={m.capTopMat} matrices={capTops} parts={PHASE_PAIRS} castShadow={false} />
    </>
  );
}

/** Twelve memory chips, one per project. */
function Memory({ tex }: { tex: Textures }) {
  const m = useMemo(
    () => ({
      geo: new THREE.BoxGeometry(MEM.w, MEM.h, MEM.d),
      side: new THREE.MeshStandardMaterial({ color: "#0f1012", roughness: 0.6 }),
      top: new THREE.MeshStandardMaterial({ map: tex.mem, roughness: 0.58, metalness: 0.05 }),
    }),
    [tex],
  );
  return (
    <>
      {Array.from({ length: 12 }, (_, i) => {
        const c = memCentre(i);
        return (
          <Part key={i} of={["projects", i]}>
            <mesh geometry={m.geo} material={m.side} position={[c.x, MEM.h / 2, c.z]} castShadow receiveShadow />
            <Top x={c.x} z={c.z} y={MEM.h} w={MEM.w} d={MEM.d} uv={atlasUV("mem", i)} material={m.top} />
          </Part>
        );
      })}
    </>
  );
}

/** Two quad-flat-pack ROMs with gull-wing leads on every side. */
function Roms({ tex }: { tex: Textures }) {
  const m = useMemo(
    () => ({
      geo: new THREE.BoxGeometry(QFP.s, QFP.h - 0.15, QFP.s),
      side: new THREE.MeshStandardMaterial({ color: "#101113", roughness: 0.6 }),
      top: new THREE.MeshStandardMaterial({ map: tex.qfp, roughness: 0.58, metalness: 0.05 }),
      legGeo: new THREE.BoxGeometry(0.2, 0.08, 1.0),
      legMat: new THREE.MeshStandardMaterial({ color: "#c7cbd1", metalness: 1, roughness: 0.3 }),
    }),
    [tex],
  );
  const legs = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    const pitch = (QFP.s - 1.2) / (QFP.legs - 1);
    for (const z of QFP.z)
      for (let k = 0; k < QFP.legs; k++) {
        const o = -QFP.s / 2 + 0.6 + k * pitch;
        const e = QFP.s / 2 + 0.45;
        out.push(mat(QFP.x + o, 0.1, z - e), mat(QFP.x + o, 0.1, z + e));
        out.push(mat(QFP.x - e, 0.1, z + o, Math.PI / 2), mat(QFP.x + e, 0.1, z + o, Math.PI / 2));
      }
    return out;
  }, []);
  return (
    <>
      {QFP.z.map((z, i) => (
        <Part key={i} of={["education", i]}>
          <mesh geometry={m.geo} material={m.side} position={[QFP.x, 0.15 + (QFP.h - 0.15) / 2, z]} castShadow receiveShadow />
          <Top x={QFP.x} z={z} y={QFP.h} w={QFP.s} d={QFP.s} uv={atlasUV("qfp", i)} material={m.top} />
        </Part>
      ))}
      <Marks map={tex.schools} litMap={tex.schoolsLit} room="education" spots={ROM_SPOTS} size={QFP.s * 0.56} />
      <Instances geometry={m.legGeo} material={m.legMat} matrices={legs} parts={legs.map((_, k) => ["education", k < legs.length / 2 ? 0 : 1])} castShadow={false} />
    </>
  );
}

/** Display outputs through the steel bracket on the west edge. */
function Outputs({ tex }: { tex: Textures }) {
  const m = useMemo(() => {
    const steel = new THREE.MeshStandardMaterial({ color: "#7d828a", metalness: 0.9, roughness: 0.38 });
    const face = new THREE.MeshStandardMaterial({ map: tex.port, metalness: 0.7, roughness: 0.35 });
    const bracketFace = new THREE.MeshStandardMaterial({ map: tex.bracket, metalness: 0.85, roughness: 0.42 });
    return {
      shell: new THREE.BoxGeometry(PORT.x1 - PORT.x0, PORT.h, PORT.w),
      steel,
      face,
      bracket: new THREE.BoxGeometry(BRACKET.x1 - BRACKET.x0, BRACKET.y1 - BRACKET.y0, BRACKET.z1 - BRACKET.z0),
      bracketMats: [steel, bracketFace, steel, steel, steel, steel],
    };
  }, [tex]);
  return (
    <>
      <mesh
        geometry={m.bracket}
        material={m.bracketMats}
        position={[(BRACKET.x0 + BRACKET.x1) / 2, (BRACKET.y0 + BRACKET.y1) / 2, (BRACKET.z0 + BRACKET.z1) / 2]}
        castShadow
        receiveShadow
      />
      {PORT.z.map((z, i) => (
        <Part key={i} of={["life", i]}>
          <mesh geometry={m.shell} material={m.steel} position={[(PORT.x0 + PORT.x1) / 2, PORT.h / 2, z]} castShadow receiveShadow />
          <PortFace z={z} i={i} material={m.face} />
        </Part>
      ))}
    </>
  );
}

function PortFace({ z, i, material }: { z: number; i: number; material: THREE.Material }) {
  const geo = useMemo(() => uvRect(new THREE.PlaneGeometry(PORT.w, PORT.h), atlasUV("port", i)), [i]);
  return <mesh geometry={geo} material={material} position={[PORT.x0 - 0.01, PORT.h / 2, z]} rotation-y={-Math.PI / 2} />;
}

/** The 16-pin power connector in the corner. */
function PowerIn() {
  const m = useMemo(
    () => ({
      geo: new THREE.BoxGeometry(9, 3.4, 3.2),
      mat: new THREE.MeshStandardMaterial({ color: "#121214", roughness: 0.5 }),
      pinGeo: new THREE.BoxGeometry(0.8, 0.02, 0.8),
      pinMat: new THREE.MeshStandardMaterial({ color: "#050505", roughness: 1 }),
    }),
    [],
  );
  const pins = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    for (let i = 0; i < 8; i++) for (const dz of [-0.6, 0.6]) out.push(mat(46.5 + i * 1.0, 3.41, -35 + dz));
    return out;
  }, []);
  return (
    <>
      <mesh geometry={m.geo} material={m.mat} position={[50, 1.7, -35]} castShadow receiveShadow />
      <Instances geometry={m.pinGeo} material={m.pinMat} matrices={pins} castShadow={false} />
    </>
  );
}

export function Package({ tex }: { tex: Textures }) {
  const m = useMemo(() => {
    const dark = new THREE.MeshStandardMaterial({ color: "#07080a", roughness: 0.8 });
    return {
      dark,
      pcbTop: new THREE.MeshStandardMaterial({ map: tex.pcb, roughness: 0.62, metalness: 0.15 }),
      substrateTop: new THREE.MeshStandardMaterial({ map: tex.substrate, roughness: 0.5, metalness: 0.1 }),
      substrateSide: new THREE.MeshStandardMaterial({ color: "#1b201c", roughness: 0.6 }),
      interposer: new THREE.MeshPhysicalMaterial({ color: "#4a4e57", metalness: 0.9, roughness: 0.28 }),
      dieSide: new THREE.MeshStandardMaterial({ color: "#121318", metalness: 0.7, roughness: 0.3 }),
      dieTop: new THREE.MeshPhysicalMaterial({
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
      }),
      hbmTop: new THREE.MeshPhysicalMaterial({
        map: tex.hbmTop,
        metalness: 0.5,
        roughness: 0.32,
        clearcoat: 0.7,
        clearcoatRoughness: 0.2,
        iridescence: 0.45,
        iridescenceIOR: 1.5,
        iridescenceThicknessMap: tex.hbmFilm,
        iridescenceThicknessRange: [260, 560],
      }),
      hbmSide: new THREE.MeshStandardMaterial({ map: tex.hbmSide, metalness: 0.6, roughness: 0.35 }),
      underfill: new THREE.MeshStandardMaterial({ color: "#0b0c0d", roughness: 0.9 }),
    };
  }, [tex]);

  // Box face order: +x, -x, +y, -y, +z, -z.
  const pcbMats = [m.dark, m.dark, m.pcbTop, m.dark, m.dark, m.dark];
  const ss = m.substrateSide;
  const subMats = [ss, ss, m.substrateTop, ss, ss, ss];
  const dieH = DIE.y1 - DIE.y0;
  const hbmH = HBM.y1 - HBM.y0;

  return (
    <group>
      <mesh
        position={[(PCB.x0 + PCB.x1) / 2, PCB.top - PCB.thick / 2, (PCB.z0 + PCB.z1) / 2]}
        material={pcbMats}
        receiveShadow
      >
        <boxGeometry args={[PCB.x1 - PCB.x0, PCB.thick, PCB.z1 - PCB.z0]} />
      </mesh>
      <Fingers />
      <PowerStage tex={tex} />
      <Memory tex={tex} />
      <Roms tex={tex} />
      <Outputs tex={tex} />
      <PowerIn />
      <Passives />

      <Part of={["skills", 0]}>
        {/* Package substrate */}
        <mesh position={[0, SUBSTRATE.y1 / 2, 0]} material={subMats} castShadow receiveShadow>
          <boxGeometry args={[SUBSTRATE.w, SUBSTRATE.y1 - SUBSTRATE.y0, SUBSTRATE.d]} />
        </mesh>
        <mesh position={[0, (INTERPOSER.y0 + INTERPOSER.y1) / 2, 0]} material={m.interposer} castShadow receiveShadow>
          <boxGeometry args={[INTERPOSER.w, INTERPOSER.y1 - INTERPOSER.y0, INTERPOSER.d]} />
        </mesh>

        {/* Die */}
        <mesh position={[0, DIE.y0 + 0.05, 0]} material={m.underfill}>
          <boxGeometry args={[DIE_W + 0.36, 0.1, DIE_D + 0.36]} />
        </mesh>
        <mesh position={[0, DIE.y0 + dieH / 2, 0]} material={m.dieSide} castShadow receiveShadow>
          <boxGeometry args={[DIE_W, dieH, DIE_D]} />
        </mesh>
        <mesh position={[0, DIE.y1 + 0.001, 0]} rotation-x={-Math.PI / 2} material={m.dieTop} receiveShadow>
          <planeGeometry args={[DIE_W, DIE_D]} />
        </mesh>

        {/* HBM stacks */}
        {[-1, 1].flatMap((side) =>
          HBM_Z.map((z) => (
            <group key={`${side}${z}`} position={[side * HBM_X, 0, z]}>
              <mesh position={[0, HBM.y0 + 0.05, 0]} material={m.underfill}>
                <boxGeometry args={[HBM.w + 0.28, 0.1, HBM.d + 0.28]} />
              </mesh>
              <mesh position={[0, HBM.y0 + hbmH / 2, 0]} material={m.hbmSide} castShadow receiveShadow>
                <boxGeometry args={[HBM.w, hbmH, HBM.d]} />
              </mesh>
              <mesh position={[0, HBM.y1 + 0.001, 0]} rotation-x={-Math.PI / 2} material={m.hbmTop} receiveShadow>
                <planeGeometry args={[HBM.w, HBM.d]} />
              </mesh>
            </group>
          )),
        )}
      </Part>
    </group>
  );
}
