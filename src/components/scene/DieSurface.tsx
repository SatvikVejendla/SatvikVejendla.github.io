"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { DIE_CZ, DIE_D, DIE_W } from "@/lib/regions";

const vert = /* glsl */ `
  varying vec2 vP;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vP = wp.xz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const frag = /* glsl */ `
  precision highp float;

  varying vec2 vP;
  uniform vec2  uFocus;
  uniform vec3  uAccent;
  uniform vec2  uHalf;
  uniform vec2  uCentre;
  uniform float uIntensity;

  float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  // Anti-aliased grid lines at pitch s, widened by w screen-pixels.
  float grid(vec2 p, float s, float w) {
    vec2 q = p / s;
    vec2 f = abs(fract(q) - 0.5);
    vec2 d = f / fwidth(q);
    return 1.0 - clamp(min(d.x, d.y) - w, 0.0, 1.0);
  }

  void main() {
    // --- etched routing layers -------------------------------------
    float fine  = grid(vP, 0.55, 0.0);
    float mid   = grid(vP, 2.2,  0.5);
    float rail  = grid(vP, 8.8,  1.6);

    // --- vias: only some cells get one -----------------------------
    vec2 cell = floor(vP / 2.2);
    float h   = hash21(cell);
    vec2 lp   = fract(vP / 2.2) - 0.5;
    float r   = length(lp) * 2.2;
    float via = smoothstep(0.16, 0.10, r) * step(0.62, h);

    // --- proximity to the region the camera is inspecting ----------
    // The only thing that changes on this surface is where the light is,
    // and that only moves because the camera does.
    float fd   = length(vP - uFocus);
    float glow = exp(-fd * 0.085);

    vec3 base  = vec3(0.017, 0.026, 0.043);
    vec3 trace = mix(vec3(0.050, 0.078, 0.122), uAccent * 0.55, glow * 0.9);

    vec3 col = base;
    col += trace * (fine * 0.26 + mid * 0.5 + rail * 0.9);
    col += uAccent * via * (0.18 + glow * 1.5);
    col += uAccent * glow * 0.06;

    // --- fade the die toward its edges -----------------------------
    vec2 e = abs(vP - uCentre) / uHalf;
    float edge = 1.0 - smoothstep(0.80, 1.0, max(e.x, e.y));
    col *= mix(0.28, 1.0, edge);

    gl_FragColor = vec4(col * uIntensity, 1.0);
    #include <colorspace_fragment>
  }
`;

export function DieSurface({
  focusRef,
  color,
}: {
  /** Where the camera is currently looking, in die space. */
  focusRef: React.RefObject<THREE.Vector3>;
  color: string;
}) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const target = useRef(new THREE.Color());

  const uniforms = useRef({
    uFocus: { value: new THREE.Vector2(0, 0) },
    uAccent: { value: new THREE.Color("#22d3ee") },
    uHalf: { value: new THREE.Vector2(DIE_W / 2, DIE_D / 2) },
    uCentre: { value: new THREE.Vector2(0, DIE_CZ) },
    uIntensity: { value: 1 },
  });

  useFrame((_, dt) => {
    const u = mat.current?.uniforms;
    if (!u) return;
    const f = focusRef.current;
    u.uFocus.value.set(f.x, f.z);
    u.uAccent.value.lerp(target.current.set(color), 1 - Math.exp(-3 * dt));
  });

  return (
    <mesh
      rotation-x={-Math.PI / 2}
      position={[0, 0.001, DIE_CZ]}
      receiveShadow={false}
    >
      <planeGeometry args={[DIE_W, DIE_D, 1, 1]} />
      <shaderMaterial
        ref={mat}
        // Stable uniforms object owned by this component; three.js reads it
        // by reference and the frame loop writes .value in place.
        // eslint-disable-next-line react-hooks/refs
        uniforms={uniforms.current}
        vertexShader={vert}
        fragmentShader={frag}
      />
    </mesh>
  );
}
