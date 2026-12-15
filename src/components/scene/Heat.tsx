"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { damp } from "@/lib/anim";
import { BLOCKS, DIE, DIE_D, DIE_W, HBM, hbmCentre, type Block } from "@/lib/chip";
import { PROJECTS } from "@/lib/data";
import { goToId } from "@/lib/nav";
import { useApp } from "@/lib/store";
import { VIEWS } from "@/lib/views";
import type { Textures } from "./textures";

/**
 * The thermal layer. Each functional block has an additive overlay that
 * samples the glow mask of its own circuitry; its "heat" rises when the room
 * it belongs to is open and peaks on whatever is selected. Attention is heat.
 */

const EMBER = new THREE.Color("#ff7a2e");
const WHITE_HOT = new THREE.Color("#ffe6cc");

/** Selecting a block = choosing the matching item in its room. */
export function selectBlock(b: Block) {
  const s = useApp.getState();
  if (b.group === "work") s.set({ job: b.index });
  if (b.group === "projects") {
    const cat = PROJECTS[b.index].category;
    s.set({ project: b.index, filter: s.filter === "ALL" || s.filter === cat ? s.filter : "ALL" });
  }
  if (b.group === "skills") s.set({ skill: b.index });
  if (b.group === "education") s.set({ school: b.index });
  if (b.group === "life") s.set({ fav: b.index });
}

function uvRect(geo: THREE.PlaneGeometry, u0: number, u1: number, vBot: number, vTop: number) {
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), vBot + uv.getY(i) * (vTop - vBot));
  }
  uv.needsUpdate = true;
  return geo;
}

function heatTarget(b: Block, s: ReturnType<typeof useApp.getState>, time: number, seed: number) {
  const v = VIEWS[s.view].id;
  let h: number;

  if (v === "index") {
    // Idle workload: blocks flare and cool on their own schedule.
    const w = Math.max(0, Math.sin(time * 0.55 + seed * 40));
    h = 0.6 * Math.pow(w, 16);
  } else if (b.group === v) {
    h = 0.06;
    if (v === "work" && b.index === s.job) h = 1;
    if (v === "projects") {
      if (b.index === s.project) h = 1;
      else if (s.filter !== "ALL" && PROJECTS[b.index]?.category === s.filter) h = 0.45;
    }
    if (v === "skills" && b.index === s.skill) h = 1;
    if (v === "education") h = s.school === null ? 0.45 : b.index === s.school ? 1 : 0.12;
    if (v === "life") h = s.fav === null ? 0.3 : b.index === s.fav ? 1 : 0.1;
    if (v === "contact") h = 1;
  } else {
    h = 0.02;
  }

  const hv = s.hover;
  if (hv) {
    if (hv === b.id) h = Math.max(h, 0.85);
    else if (hv === `group:${b.group}`) h = Math.max(h, 0.6);
  }
  return h;
}

export function Heat({ tex }: { tex: Textures }) {
  const items = useMemo(
    () =>
      BLOCKS.map((b, i) => {
        const w = b.x1 - b.x0;
        const d = b.z1 - b.z0;
        const geo = new THREE.PlaneGeometry(w, d);
        if (b.pattern === "hbm") {
          const c = hbmCentre(b.stack!);
          const sx0 = c.x - HBM.w / 2;
          const sz0 = c.z - HBM.d / 2;
          uvRect(
            geo,
            (b.x0 - sx0) / HBM.w,
            (b.x1 - sx0) / HBM.w,
            1 - (b.z1 - sz0) / HBM.d,
            1 - (b.z0 - sz0) / HBM.d,
          );
        } else {
          uvRect(
            geo,
            (b.x0 - DIE.x0) / DIE_W,
            (b.x1 - DIE.x0) / DIE_W,
            1 - (b.z1 - DIE.z0) / DIE_D,
            1 - (b.z0 - DIE.z0) / DIE_D,
          );
        }
        const material = new THREE.MeshBasicMaterial({
          map: b.pattern === "hbm" ? tex.hbmGlow : tex.dieGlow,
          color: EMBER.clone(),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        });
        return { b, geo, material, heat: 0, seed: Math.sin(i * 91.7) * 0.5 + 0.5 };
      }),
    [tex],
  );

  const bootAt = useRef<number | null>(null);
  const tmp = useMemo(() => new THREE.Color(), []);

  // Three.js objects are mutated in place every frame, by design.
  /* eslint-disable react-hooks/immutability */
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = useApp.getState();
    const time = state.clock.elapsedTime;
    if (s.booted && bootAt.current === null) bootAt.current = time;
    const since = bootAt.current === null ? -1 : time - bootAt.current;

    for (const it of items) {
      let target = s.booted ? heatTarget(it.b, s, time, it.seed) : 0;
      // Power-on: a wave of heat sweeps west to east once the loader lifts.
      if (since >= 0 && since < 2.4) {
        const sweep = -16 + since * 16;
        const cx = (it.b.x0 + it.b.x1) / 2;
        target += Math.exp(-(((cx - sweep) / 2.6) ** 2)) * 0.9;
      }
      it.heat = damp(it.heat, target, target > it.heat ? 7 : 2.6, dt);
      const h = it.heat;
      tmp.copy(EMBER).lerp(WHITE_HOT, Math.min(1, h * h * 0.9));
      tmp.multiplyScalar(3.4 * h);
      it.material.color.copy(tmp);
    }
  });
  /* eslint-enable react-hooks/immutability */

  const over = (b: Block) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const s = useApp.getState();
    s.set({ hover: b.id });
    document.body.style.cursor = "pointer";
    // Inside its own room, pointing at a block is the same as choosing it.
    if (VIEWS[s.view].id === b.group && b.group !== "education" && b.group !== "life")
      selectBlock(b);
  };
  const out = (b: Block) => () => {
    const s = useApp.getState();
    if (s.hover === b.id) s.set({ hover: null });
    document.body.style.cursor = "";
  };
  const click = (b: Block) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    selectBlock(b);
    if (VIEWS[useApp.getState().view].id !== b.group) goToId(b.group);
  };

  return (
    <group>
      {items.map((it) => (
        <mesh
          key={it.b.id}
          geometry={it.geo}
          material={it.material}
          position={[(it.b.x0 + it.b.x1) / 2, it.b.y + 0.004, (it.b.z0 + it.b.z1) / 2]}
          rotation-x={-Math.PI / 2}
          renderOrder={2}
          onPointerOver={over(it.b)}
          onPointerOut={out(it.b)}
          onClick={click(it.b)}
        />
      ))}
    </group>
  );
}
