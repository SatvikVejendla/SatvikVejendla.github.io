"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { damp, smoothstep } from "@/lib/anim";
import { BLOCKS, PCB, SUBSTRATE } from "@/lib/chip";
import { END, RUN, comesOn, power } from "@/lib/power";
import type { Route } from "@/lib/routes";
import { useApp } from "@/lib/store";
import { VIEWS } from "@/lib/views";
import type { Textures } from "./textures";

/** The studio's brightness, set on <Environment> in Scene.tsx. */
export const STUDIO = 1.5;

const RIPPLE_EVERY = 6.5;
const RIPPLE_SPEED = 19;
const GLIDE_EVERY = 8;

const vert = /* glsl */ `
  attribute float aAlong;
  attribute float aStart;
  varying float vAlong;
  varying float vStart;
  varying float vOut;
  void main() {
    vAlong = aAlong;
    vStart = aStart;
    vOut = length(position.xz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const frag = /* glsl */ `
  uniform float uT;
  uniform float uHome;
  uniform float uRipple;
  uniform vec3 uColor;
  varying float vAlong;
  varying float vStart;
  varying float vOut;
  void main() {
    // The current runs out from the chip, then the copper cools to a faint glow.
    float reached = (uT - vStart) / ${RUN.toFixed(2)};
    float on = smoothstep(vAlong - 0.04, vAlong, reached);
    float since = max(0.0, uT - vStart - vAlong * ${RUN.toFixed(2)});
    float first = on * exp(-since * 2.0) * (1.0 - smoothstep(${(END - 0.8).toFixed(2)}, ${END.toFixed(2)}, uT));
    float r = (vOut - uRipple) / (vOut > uRipple ? 1.2 : 7.0);
    float ripple = exp(-r * r);
    float a = first * 1.1 + on * uHome * (0.09 + ripple * 0.65);
    gl_FragColor = vec4(uColor * a, 1.0);
  }
`;

/** Every trace on the board as one mesh of ribbons, each running from the chip to its part. */
function copper(routes: Route[], width = 0.15) {
  const pos: number[] = [];
  const along: number[] = [];
  const start: number[] = [];
  const idx: number[] = [];
  for (const r of routes) {
    // The power lanes are drawn part to chip; light has to go the other way.
    const pts = r.group === "work" ? [...r.pts].reverse() : r.pts;
    const legs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
    const total = legs.reduce((a, b) => a + b, 0) || 1;
    const t0 = comesOn(r.group, r.index) - RUN;
    let acc = 0;
    legs.forEach((L, i) => {
      if (L < 1e-4) return;
      const [x0, z0] = pts[i];
      const [x1, z1] = pts[i + 1];
      const nx = (-(z1 - z0) / L) * (width / 2);
      const nz = ((x1 - x0) / L) * (width / 2);
      const y = PCB.top + 0.015;
      const base = pos.length / 3;
      pos.push(x0 + nx, y, z0 + nz, x0 - nx, y, z0 - nz, x1 + nx, y, z1 + nz, x1 - nx, y, z1 - nz);
      const a = acc / total;
      const b = (acc + L) / total;
      along.push(a, a, b, b);
      start.push(t0, t0, t0, t0);
      idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
      acc += L;
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aAlong", new THREE.Float32BufferAttribute(along, 1));
  g.setAttribute("aStart", new THREE.Float32BufferAttribute(start, 1));
  g.setIndex(idx);
  return g;
}

/** Where parts break through the board: their footprint, and the moment they do. */
const OPENINGS = [
  { x: 0, z: 0, w: SUBSTRATE.w, d: SUBSTRATE.d, at: comesOn("skills", 0) },
  ...BLOCKS.filter((b) => b.group === "projects" || b.group === "education" || b.group === "work").map((b) => ({
    x: (b.x0 + b.x1) / 2,
    z: (b.z0 + b.z1) / 2,
    w: b.x1 - b.x0,
    d: b.z1 - b.z0,
    at: comesOn(b.group, b.index),
  })),
];

/** A thin outline that slips out from under each part as it comes up, and stays close to it. */
function Shocks() {
  const root = useRef<THREE.Group>(null);
  const items = useMemo(() => {
    // Four sides make a square ring once it's turned an eighth of the way round.
    const geo = new THREE.RingGeometry(0.688, 0.707, 4, 1, Math.PI / 4);
    return OPENINGS.map((l) => ({
      l,
      geo,
      mat: new THREE.MeshBasicMaterial({ color: "#000", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    }));
  }, []);

  useFrame(() => {
    const g = root.current;
    if (!g) return;
    g.visible = power.t < END;
    if (!g.visible) return;
    items.forEach(({ l, mat }, i) => {
      const k = (power.t - l.at) / 0.45;
      const m = g.children[i];
      m.visible = k > 0 && k < 1;
      if (!m.visible) return;
      const out = 1 - (1 - k) ** 3;
      const reach = Math.min(1.6, l.w * 0.16) * out;
      m.scale.set(l.w + reach * 2, l.d + reach * 2, 1);
      mat.color.set("#ffd9c2").multiplyScalar(0.9 * (1 - k) ** 1.5);
    });
  });

  return (
    <group ref={root}>
      {items.map(({ l, geo, mat }, i) => (
        <mesh key={i} geometry={geo} material={mat} position={[l.x, 0.03, l.z]} rotation-x={-Math.PI / 2} renderOrder={1} raycast={() => null} />
      ))}
    </group>
  );
}

/**
 * Steps the power-on, and keeps the home page's board alive after it: copper
 * that glows, a ripple out from the chip every few seconds, a light gliding
 * over the metal and a glow under the card. Mounted before everything that
 * reads `power`, so they all see the same frame.
 */
export function Power({ routes, tex }: { routes: Route[]; tex: Textures }) {
  const scene = useThree((s) => s.scene);
  const light = useRef<THREE.PointLight>(null);
  const run = useRef({ begun: false, clock: 0 });

  const m = useMemo(
    () => ({
      geo: copper(routes),
      copper: new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: {
          uT: { value: 0 },
          uHome: { value: 0 },
          uRipple: { value: -100 },
          uColor: { value: new THREE.Color("#ff8f4d") },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
      glow: new THREE.MeshBasicMaterial({
        map: tex.halo,
        color: new THREE.Color(0, 0, 0),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        fog: false,
      }),
    }),
    [routes, tex],
  );

  /* eslint-disable react-hooks/immutability */
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = useApp.getState();
    const home = VIEWS[s.view].id === "index";
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const r = run.current;

    if (!r.begun) {
      // Opening straight into another room, the board is simply on.
      power.t = home && !still ? 0 : END;
      if (s.booted) {
        r.begun = true;
        power.home = home ? 1 : 0;
      }
    } else if (power.t < END) {
      // Leaving early hurries it along, so no room is ever left in the dark.
      power.t = Math.min(END, power.t + dt * (home ? 1 : 5));
    }
    power.level = 0.1 + 0.9 * smoothstep(Math.min(1, power.t / 2));
    power.home = damp(power.home, home ? 1 : 0, 3.5, dt);

    // Ripples start once the board is up.
    if (power.t >= END && !still) r.clock += dt;
    power.ripple = r.clock > 0 ? (r.clock % RIPPLE_EVERY) * RIPPLE_SPEED - 4 : -100;

    const lift = power.home * power.level;
    scene.environmentIntensity = STUDIO * power.level * (1 + 0.55 * power.home);

    const u = m.copper.uniforms;
    u.uT.value = power.t;
    u.uHome.value = power.home;
    u.uRipple.value = power.ripple;
    m.glow.color.set("#ff9a63").multiplyScalar(0.055 * lift);

    const l = light.current;
    if (l) {
      // Corner to corner, dimmed at either end so it never pops in.
      const k = still ? 0.5 : (r.clock % GLIDE_EVERY) / GLIDE_EVERY;
      l.position.set(-78 + 156 * k, 12, 26 - 44 * k);
      l.intensity = 1100 * lift * Math.sin(Math.PI * k) ** 1.5;
    }
  });
  /* eslint-enable react-hooks/immutability */

  return (
    <>
      <mesh geometry={m.geo} material={m.copper} renderOrder={1} raycast={() => null} />
      <mesh material={m.glow} position={[-2, -5, -3]} rotation-x={-Math.PI / 2} scale={[230, 165, 1]} renderOrder={-1} raycast={() => null}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <Shocks />
      <pointLight ref={light} color="#dfe9ff" intensity={0} distance={70} decay={2} />
    </>
  );
}
