"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { damp } from "@/lib/anim";
import { BLOCKS, CHOKE, MEM, PORT, QFP, type Block } from "@/lib/chip";
import { useApp } from "@/lib/store";
import { VIEWS } from "@/lib/views";
import { brandOf, selected } from "./Heat";

/**
 * The marker on whatever is selected in the open room: four ember corner
 * brackets on the board around the part, plus a hot rim traced round its top
 * face. It glides from part to part and pops outward on each new pick, so the
 * chosen part reads at a glance and not only by its glow.
 */

/** Where the marker sits for a part: a flat frame (local x by z) and an optional rim. */
function frameFor(b: Block) {
  const w = b.x1 - b.x0;
  const d = b.z1 - b.z0;
  const cx = (b.x0 + b.x1) / 2;
  const cz = (b.z0 + b.z1) / 2;
  if (b.kind === "port") {
    // Ports face outward through the bracket: stand the frame up around the mouth.
    return { pos: [PORT.x0 - 0.15, PORT.h / 2, cz] as const, w: PORT.h, d: PORT.w, rim: 0, vertical: true, pad: 0.7 };
  }
  if (b.kind === "gpc") return { pos: [cx, b.y + 0.02, cz] as const, w, d, rim: 0, vertical: false, pad: 0.35 };
  const rim = b.kind === "choke" ? CHOKE.h : b.kind === "mem" ? MEM.h : b.kind === "qfp" ? QFP.h : 0;
  const pad = b.kind === "qfp" ? 2.2 : b.kind === "choke" ? 1.1 : 0.9;
  return { pos: [cx, 0.04, cz] as const, w, d, rim, vertical: false, pad };
}

const EMBER = new THREE.Color("#ff6a24");
const mat = new THREE.MeshBasicMaterial({
  color: EMBER.clone().multiplyScalar(2.6),
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  toneMapped: false,
});
const rimMat = mat.clone();
const noRay = () => null;
const want = new THREE.Color();
const tint = EMBER.clone();

export function Selector() {
  const root = useRef<THREE.Group>(null);
  const arms = useRef<(THREE.Mesh | null)[]>([]);
  const rims = useRef<(THREE.Mesh | null)[]>([]);
  const box = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const st = useRef({ id: "", x: 0, y: 0, z: 0, w: 1, d: 1, pop: 0, rim: 0, vertical: false, pad: 1, on: 0 });

  useFrame((state, delta) => {
    const g = root.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const s = useApp.getState();
    const room = VIEWS[s.view].id;
    const idx = room === "index" || room === "contact" ? null : selected(room, s);
    const b = idx === null ? undefined : BLOCKS.find((k) => k.group === room && k.index === idx);
    const m = st.current;

    if (b) {
      const f = frameFor(b);
      if (b.id !== m.id) {
        const jump = m.on < 0.05 || f.vertical !== m.vertical || f.rim !== m.rim;
        if (jump) Object.assign(m, { x: f.pos[0], y: f.pos[1], z: f.pos[2], w: f.w, d: f.d });
        Object.assign(m, { id: b.id, pop: 1, rim: f.rim, vertical: f.vertical, pad: f.pad });
      }
      m.x = damp(m.x, f.pos[0], 14, dt);
      m.y = damp(m.y, f.pos[1], 14, dt);
      m.z = damp(m.z, f.pos[2], 14, dt);
      m.w = damp(m.w, f.w, 14, dt);
      m.d = damp(m.d, f.d, 14, dt);
    } else m.id = "";
    m.on = damp(m.on, b ? 1 : 0, b ? 6 : 10, dt);
    m.pop = damp(m.pop, 0, 7, dt);

    // The marker takes the brand colour of a company or school, ember otherwise.
    want.set(b ? (brandOf(b) ?? "#ff6a24") : tint);
    tint.lerp(want, 1 - Math.exp(-12 * dt));
    mat.color.copy(tint).multiplyScalar(2.6);
    rimMat.color.copy(tint).multiplyScalar(2.6);

    g.visible = m.on > 0.01;
    if (!g.visible) return;
    g.position.set(m.x, m.y, m.z);
    g.rotation.set(0, 0, m.vertical ? Math.PI / 2 : 0);

    const t = state.clock.elapsedTime;
    const breathe = 0.82 + 0.18 * Math.sin(t * 3.2);
    mat.opacity = m.on * breathe;
    rimMat.opacity = m.on * (0.55 + 0.25 * Math.sin(t * 3.2));

    // Corner brackets: two arms per corner, out past the part by pad (+ the pop).
    const size = Math.min(m.w, m.d);
    const th = THREE.MathUtils.clamp(size * 0.045, 0.07, 0.26);
    const hw = m.w / 2 + m.pad + m.pop * size * 0.35;
    const hd = m.d / 2 + m.pad + m.pop * size * 0.35;
    const len = THREE.MathUtils.clamp(size * 0.32, 0.6, 2.6);
    let k = 0;
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const a = arms.current[k++];
        const c = arms.current[k++];
        if (!a || !c) continue;
        a.position.set(sx * (hw - len / 2), 0, sz * hd);
        a.scale.set(len, th * 0.4, th);
        c.position.set(sx * hw, 0, sz * (hd - len / 2));
        c.scale.set(th, th * 0.4, len);
      }

    // Rim round the top face, just proud of it.
    const showRim = m.rim > 0 && !m.vertical;
    const r = th * 0.55;
    const rw = m.w / 2 + r * 0.5;
    const rd = m.d / 2 + r * 0.5;
    const y = m.rim - m.y + 0.02;
    const set = (i: number, x: number, z: number, sx: number, sz: number) => {
      const e = rims.current[i];
      if (!e) return;
      e.visible = showRim;
      e.position.set(x, y, z);
      e.scale.set(sx, r * 0.5, sz);
    };
    set(0, 0, -rd, rw * 2 + r, r);
    set(1, 0, rd, rw * 2 + r, r);
    set(2, -rw, 0, r, rd * 2);
    set(3, rw, 0, r, rd * 2);
  });

  return (
    <group ref={root} visible={false}>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} ref={(e) => void (arms.current[i] = e)} geometry={box} material={mat} renderOrder={3} raycast={noRay} />
      ))}
      {Array.from({ length: 4 }, (_, i) => (
        <mesh key={i} ref={(e) => void (rims.current[i] = e)} geometry={box} material={rimMat} renderOrder={3} raycast={noRay} />
      ))}
    </group>
  );
}
