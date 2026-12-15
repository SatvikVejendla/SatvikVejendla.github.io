"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { damp } from "@/lib/anim";
import { PCB } from "@/lib/chip";
import type { Route } from "@/lib/routes";
import { useApp } from "@/lib/store";
import { VIEWS } from "@/lib/views";

/**
 * Signal pulses running down the copper. One ribbon mesh for every pulsed
 * route; the fragment shader places a bright head and a fading tail along each
 * ribbon's own arc length, so nothing is animated on the CPU.
 */

const vert = /* glsl */ `
  attribute float aDist;
  attribute float aLen;
  attribute float aSeed;
  varying float vDist;
  varying float vLen;
  varying float vSeed;
  varying vec2 vXZ;
  void main() {
    vDist = aDist;
    vLen = aLen;
    vSeed = aSeed;
    vXZ = position.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const frag = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColor;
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
    float fade = 1.0 - smoothstep(26.0, 48.0, length(vXZ));
    float a = (body * 0.9 + tip * 1.6) * fade * uIntensity;
    gl_FragColor = vec4(uColor * a, 1.0);
  }
`;

function ribbon(routes: Route[], width: number) {
  const pos: number[] = [];
  const dist: number[] = [];
  const len: number[] = [];
  const seed: number[] = [];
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
      const nx = (-(z1 - z0) / L) * (width / 2);
      const nz = ((x1 - x0) / L) * (width / 2);
      const y = PCB.top + 0.02;
      pos.push(x0 + nx, y, z0 + nz, x0 - nx, y, z0 - nz, x1 + nx, y, z1 + nz, x1 - nx, y, z1 - nz);
      dist.push(acc, acc, acc + L, acc + L);
      for (let k = 0; k < 4; k++) {
        len.push(total);
        seed.push(Math.abs(sd));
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
        uIntensity: { value: 0 },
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
    const want = !s.booted ? 0 : v === "contact" ? 2.2 : v === "index" ? 1 : 0.4;
    const u = material.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uIntensity.value = damp(u.uIntensity.value, want, 2, Math.min(delta, 0.05));
  });
  /* eslint-enable react-hooks/immutability */

  return <mesh geometry={geo} material={material} renderOrder={1} />;
}
