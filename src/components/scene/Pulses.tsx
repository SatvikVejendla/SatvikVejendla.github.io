"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { damp } from "@/lib/anim";
import { PCB } from "@/lib/chip";
import type { Group } from "@/lib/chip";
import type { Route } from "@/lib/routes";
import { useApp } from "@/lib/store";
import { VIEWS } from "@/lib/views";
import { selected } from "./Heat";

/**
 * Signal pulses running down the copper. One ribbon mesh for every pulsed
 * route; the fragment shader places a bright head and a fading tail along each
 * ribbon's own arc length, so nothing is animated on the CPU.
 */

const vert = /* glsl */ `
  attribute float aDist;
  attribute float aLen;
  attribute float aSeed;
  attribute float aGroup;
  attribute float aIdx;
  uniform float uGroup[7];
  uniform float uSel[7];
  varying float vI;
  varying float vDist;
  varying float vLen;
  varying float vSeed;
  varying vec2 vXZ;
  void main() {
    vDist = aDist;
    vLen = aLen;
    vSeed = aSeed;
    vXZ = position.xz;
    int g = int(aGroup + 0.5);
    float sel = uSel[g];
    float boost = sel < 0.0 ? 1.0 : abs(aIdx - sel) < 0.5 ? 1.9 : 0.3;
    vI = uGroup[g] * boost;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const frag = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  varying float vI;
  varying float vDist;
  varying float vLen;
  varying float vSeed;
  varying vec2 vXZ;
  void main() {
    float speed = 7.0 + vSeed * 5.0;
    float period = vLen + 30.0 + vSeed * 30.0;
    float head = mod(uTime * speed + vSeed * period, period);
    float d = head - vDist;
    float tail = 6.0;
    float body = step(0.0, d) * pow(1.0 - clamp(d / tail, 0.0, 1.0), 2.2);
    float tip = exp(-abs(d) * 3.0);
    float a = min(2.2, (body * 0.9 + tip * 1.4) * vI);
    gl_FragColor = vec4(uColor * a, 1.0);
  }
`;

const GROUPS: (Group | null)[] = [null, "work", "projects", "skills", "education", "life", "contact"];

function ribbon(routes: Route[], width: number) {
  const pos: number[] = [];
  const dist: number[] = [];
  const len: number[] = [];
  const seed: number[] = [];
  const group: number[] = [];
  const index: number[] = [];
  const idx: number[] = [];
  let base = 0;
  routes.forEach((r, ri) => {
    let total = 0;
    for (let i = 1; i < r.pts.length; i++)
      total += Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]);
    const sd = (Math.sin(ri * 78.233) * 43758.5453) % 1;
    let acc = 0;
    for (let i = 1; i < r.pts.length; i++) {
      const [x0, z0] = r.pts[i - 1];
      const [x1, z1] = r.pts[i];
      const L = Math.hypot(x1 - x0, z1 - z0);
      if (L < 1e-4) continue;
      const nx = (-(z1 - z0) / L) * (width / 2);
      const nz = ((x1 - x0) / L) * (width / 2);
      const y = PCB.top + 0.02;
      pos.push(x0 + nx, y, z0 + nz, x0 - nx, y, z0 - nz, x1 + nx, y, z1 + nz, x1 - nx, y, z1 - nz);
      dist.push(acc, acc, acc + L, acc + L);
      for (let k = 0; k < 4; k++) {
        len.push(total);
        seed.push(Math.abs(sd));
        group.push(r.group ? GROUPS.indexOf(r.group) : 0);
        index.push(r.index);
      }
      // Wound so the ribbon faces up (+y), toward the camera.
      idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
      base += 4;
      acc += L;
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aDist", new THREE.Float32BufferAttribute(dist, 1));
  g.setAttribute("aLen", new THREE.Float32BufferAttribute(len, 1));
  g.setAttribute("aSeed", new THREE.Float32BufferAttribute(seed, 1));
  g.setAttribute("aGroup", new THREE.Float32BufferAttribute(group, 1));
  g.setAttribute("aIdx", new THREE.Float32BufferAttribute(index, 1));
  g.setIndex(idx);
  return g;
}

export function Pulses({ routes }: { routes: Route[] }) {
  const { geo, material } = useMemo(() => {
    const geo = ribbon(
      routes.filter((r) => r.pulse),
      0.14,
    );
    const material = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: {
        uTime: { value: 0 },
        uGroup: { value: new Array(7).fill(0) },
        uSel: { value: new Array(7).fill(-1) },
        uColor: { value: new THREE.Color("#ff8a3d").multiplyScalar(1.4) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    return { geo, material };
  }, [routes]);

  /* eslint-disable react-hooks/immutability */
  useFrame((state, delta) => {
    const s = useApp.getState();
    const v = VIEWS[s.view].id;
    const u = material.uniforms;
    const dt = Math.min(delta, 0.05);
    u.uTime.value = state.clock.elapsedTime;
    GROUPS.forEach((g, k) => {
      // The ROMs' lanes run right under the class list, and would strike it through.
      const own = g === "contact" ? 1.4 : g === "education" ? 0.05 : 1.1;
      const want = !s.booted ? 0 : v === "index" ? 0.9 : g === v ? own : 0.2;
      u.uGroup.value[k] = damp(u.uGroup.value[k], want, 2.2, dt);
      const sel = g && g === v ? selected(g, s) : null;
      u.uSel.value[k] = sel ?? -1;
    });
  });
  /* eslint-enable react-hooks/immutability */

  return <mesh geometry={geo} material={material} renderOrder={1} />;
}
