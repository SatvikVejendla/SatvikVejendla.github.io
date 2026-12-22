"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { agxInverse } from "@/lib/agx";
import { damp } from "@/lib/anim";
import { BLOCKS, CHOKE, DIE, DIE_D, DIE_W, MEM, PORT, QFP, type Block } from "@/lib/chip";
import { EDUCATION, EXPERIENCE, PROJECTS } from "@/lib/data";
import { goToId } from "@/lib/nav";
import { useApp } from "@/lib/store";
import { VIEWS } from "@/lib/views";
import { atlasUV, uvRect, type Textures } from "./textures";

/**
 * The thermal layer. Every part that stands for something has an additive
 * overlay sampling the glow mask of its own markings, plus a soft halo of
 * heat bleeding into the board around it. Its heat rises when its room is
 * open and peaks on whatever is selected. Attention is heat.
 */

const EMBER = new THREE.Color("#ff7a2e");
const WHITE_HOT = new THREE.Color("#ffe6cc");
const WHITE = new THREE.Color("#ffffff");

/**
 * Parts that stand for a company or school take on its colour when selected:
 * a deep shade of it (the same one the school cards use), so the part's own
 * markings still read on top.
 */
/** A hex colour scaled toward black in sRGB. */
function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => Math.round(x * k));
  return `#${c.map((x) => x.toString(16).padStart(2, "0")).join("")}`;
}

function brandFill(b: Block, dim = 1): THREE.Color | null {
  const hex = b.group === "work" ? EXPERIENCE[b.index]?.color : b.group === "education" ? EDUCATION[b.index]?.color : null;
  if (!hex) return null;
  // The post chain tone-maps with AgX, which drains strong colours (scarlet
  // comes out salmon), so render the input AgX turns back into the brand.
  // Bright brands are deepened until the paint stays under the bloom
  // threshold, or it would haze.
  let k = 1;
  let v = agxInverse(hex);
  while (k > 0.4 && 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] > 0.7) {
    k -= 0.04;
    v = agxInverse(shade(hex, k));
  }
  if (dim < 1) v = agxInverse(shade(hex, k * dim));
  return new THREE.Color(v[0], v[1], v[2]);
}

/** Selecting a part = choosing the matching item in its room. */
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

/** The index currently selected in a room, if any. */
export function selected(group: Block["group"], s: ReturnType<typeof useApp.getState>) {
  if (group === "work") return s.job;
  if (group === "projects") return s.project;
  if (group === "skills") return s.skill;
  if (group === "education") return s.school;
  if (group === "life") return s.fav;
  return null;
}

function heatTarget(b: Block, s: ReturnType<typeof useApp.getState>, time: number, seed: number) {
  const v = VIEWS[s.view].id;
  let h: number;
  if (v === "index") {
    // Idle workload: parts flare and cool on their own schedule.
    const w = Math.max(0, Math.sin(time * 0.5 + seed * 40));
    h = 0.7 * Math.pow(w, 14);
  } else if (b.group === v) {
    const sel = selected(b.group, s);
    if (v === "contact") h = 1;
    else if (sel === null) h = 0.4;
    else if (b.index === sel) h = 1;
    else if (v === "projects" && s.filter !== "ALL" && PROJECTS[b.index]?.category === s.filter) h = 0.35;
    else h = 0.02;
  } else {
    h = 0.015;
  }
  const hv = s.hover;
  if (hv) {
    if (hv === b.id) h = Math.max(h, 0.85);
    else if (hv === `group:${b.group}`) h = Math.max(h, 0.55);
  }
  return h;
}

type Item = {
  b: Block;
  glow: { geo: THREE.BufferGeometry; pos: [number, number, number]; rot: [number, number, number] };
  halo: { pos: [number, number, number]; scale: [number, number, number] } | null;
  hit: { geo: THREE.BufferGeometry; pos: [number, number, number] };
  material: THREE.MeshBasicMaterial;
  /** Brand-colour paint over the part's top, faded in while it's selected. */
  fillMat: THREE.MeshBasicMaterial | null;
  /** The same paint down its four sides, a touch darker so it still reads as a block. */
  wrap: { geo: THREE.BufferGeometry; pos: [number, number, number]; mats: THREE.MeshBasicMaterial[] } | null;
  fill: number;
  haloMat: THREE.MeshBasicMaterial;
  heat: number;
  seed: number;
};

const UNPAINTED = new THREE.MeshBasicMaterial({ visible: false });
const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];

function build(b: Block, i: number, tex: Textures): Omit<Item, "heat" | "fill"> {
  const w = b.x1 - b.x0;
  const d = b.z1 - b.z0;
  const cx = (b.x0 + b.x1) / 2;
  const cz = (b.z0 + b.z1) / 2;
  let map = tex.dieGlow;
  let glow: Item["glow"];
  let halo: Item["halo"] = { pos: [cx, 0.012, cz], scale: [w * 2.6, d * 2.6, 1] };
  let hit: Item["hit"];

  if (b.kind === "gpc") {
    const geo = uvRect(new THREE.PlaneGeometry(w, d), [
      (b.x0 - DIE.x0) / DIE_W,
      (b.x1 - DIE.x0) / DIE_W,
      1 - (b.z1 - DIE.z0) / DIE_D,
      1 - (b.z0 - DIE.z0) / DIE_D,
    ]);
    glow = { geo, pos: [cx, b.y + 0.004, cz], rot: FLAT };
    halo = null;
    hit = { geo: new THREE.BoxGeometry(w, 0.05, d), pos: [cx, b.y, cz] };
  } else if (b.kind === "port") {
    map = tex.portGlow;
    const geo = uvRect(new THREE.PlaneGeometry(PORT.w, PORT.h), atlasUV("port", b.index));
    glow = { geo, pos: [PORT.x0 - 0.03, PORT.h / 2, cz], rot: [0, -Math.PI / 2, 0] };
    halo = { pos: [PORT.x1 - 2, 0.012, cz], scale: [16, PORT.w * 2.4, 1] };
    hit = { geo: new THREE.BoxGeometry(PORT.x1 - PORT.x0, PORT.h, PORT.w), pos: [cx, PORT.h / 2, cz] };
  } else if (b.kind === "edge") {
    map = tex.edgeGlow;
    glow = { geo: new THREE.PlaneGeometry(w, d), pos: [cx, 0.03, cz], rot: FLAT };
    halo = { pos: [cx, 0.012, cz - 1], scale: [w * 1.15, 12, 1] };
    hit = { geo: new THREE.BoxGeometry(w, 0.1, d), pos: [cx, 0.03, cz] };
  } else {
    const kind = b.kind as "choke" | "mem" | "qfp";
    map = kind === "choke" ? tex.chokeGlow : kind === "mem" ? tex.memGlow : tex.qfpGlow;
    const geo = uvRect(new THREE.PlaneGeometry(w, d), atlasUV(kind, b.index));
    glow = { geo, pos: [cx, b.y + 0.006, cz], rot: FLAT };
    const h = kind === "choke" ? CHOKE.h : kind === "mem" ? MEM.h : QFP.h;
    hit = { geo: new THREE.BoxGeometry(w, h, d), pos: [cx, h / 2, cz] };
  }

  const material = new THREE.MeshBasicMaterial({
    map,
    color: new THREE.Color(0, 0, 0),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const haloMat = new THREE.MeshBasicMaterial({
    map: tex.halo,
    color: new THREE.Color(0, 0, 0),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const paint = (dim: number) => {
    const color = brandFill(b, dim);
    // Unlit: the studio lighting's sheen was washing the colour out to pink.
    return (
      color &&
      new THREE.MeshBasicMaterial({
        color,
        toneMapped: false,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
  };
  const fillMat = paint(1);
  const flank = paint(0.72);
  const front = paint(0.84);
  let wrap: Item["wrap"] = null;
  if (flank && front) {
    const foot = b.kind === "qfp" ? 0.15 : 0;
    // Box face order: +x, -x, +y, -y, +z, -z. The top has its own paint.
    wrap = {
      geo: new THREE.BoxGeometry(w + 0.02, b.y - foot, d + 0.02),
      pos: [cx, (b.y + foot) / 2, cz],
      mats: [flank, flank, UNPAINTED, UNPAINTED, front, front],
    };
  }
  return { b, glow, halo, hit, material, fillMat, wrap, haloMat, seed: Math.sin(i * 91.7) * 0.5 + 0.5 };
}

const HIT = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const noRay = () => null;

export function Heat({ tex }: { tex: Textures }) {
  const items = useMemo<Item[]>(() => BLOCKS.map((b, i) => ({ ...build(b, i, tex), heat: 0, fill: 0 })), [tex]);
  const haloGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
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
      // Power-on: a wave of heat sweeps across the card once the loader lifts.
      if (since >= 0 && since < 3) {
        const sweep = -70 + since * 50;
        const cx = (it.b.x0 + it.b.x1) / 2;
        target += Math.exp(-(((cx - sweep) / 9) ** 2)) * 0.9;
      }
      it.heat = damp(it.heat, target, target > it.heat ? 7 : 2.6, dt);
      const h = it.heat;
      tmp.copy(EMBER).lerp(WHITE_HOT, Math.min(1, h * h * 0.55));
      // On a painted part the markings burn plain white, not ember on top of the colour.
      if (it.fillMat) tmp.lerp(WHITE, it.fill);
      // Painted parts keep their markings under the bloom threshold, or the
      // bloom hazes the paint toward pink.
      const paint = it.fillMat ? 1 - 0.68 * it.fill : 1;
      it.material.color.copy(tmp).multiplyScalar((it.b.kind === "edge" ? 1.3 : 2.3) * h * paint);
      it.haloMat.color.copy(EMBER).multiplyScalar(0.55 * h * h);
      if (it.fillMat) {
        const on = s.booted && VIEWS[s.view].id === it.b.group && selected(it.b.group, s) === it.b.index;
        it.fill = damp(it.fill, on ? 1 : 0, on ? 9 : 6, dt);
        it.fillMat.opacity = it.fill;
        it.fillMat.visible = it.fill > 0.005;
        for (const m of it.wrap?.mats ?? []) {
          if (m === UNPAINTED) continue;
          m.opacity = it.fill;
          m.visible = it.fillMat.visible;
        }
      }
    }
  });
  /* eslint-enable react-hooks/immutability */

  const over = (b: Block) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const s = useApp.getState();
    s.set({ hover: b.id });
    document.body.style.cursor = "pointer";
    // Inside its own room, pointing at a part is the same as choosing it.
    if (VIEWS[s.view].id === b.group) selectBlock(b);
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
        <group key={it.b.id}>
          <mesh
            geometry={it.glow.geo}
            material={it.material}
            position={it.glow.pos}
            rotation={it.glow.rot}
            renderOrder={2}
            raycast={noRay}
          />
          {it.fillMat && (
            <mesh
              geometry={it.glow.geo}
              material={it.fillMat}
              position={[it.glow.pos[0], it.glow.pos[1] - 0.003, it.glow.pos[2]]}
              rotation={it.glow.rot}
              renderOrder={1.5}
              raycast={noRay}
            />
          )}
          {it.wrap && (
            <mesh geometry={it.wrap.geo} material={it.wrap.mats} position={it.wrap.pos} renderOrder={1.5} raycast={noRay} />
          )}
          {it.halo && (
            <mesh
              geometry={haloGeo}
              material={it.haloMat}
              position={it.halo.pos}
              rotation-x={-Math.PI / 2}
              scale={it.halo.scale}
              renderOrder={1}
              raycast={noRay}
            />
          )}
          <mesh
            geometry={it.hit.geo}
            material={HIT}
            position={it.hit.pos}
            onPointerOver={over(it.b)}
            onPointerOut={out(it.b)}
            onClick={click(it.b)}
          />
        </group>
      ))}
    </group>
  );
}
