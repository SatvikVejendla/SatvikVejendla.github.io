"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  Noise,
  Vignette,
} from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { damp } from "@/lib/anim";
import { REGIONS } from "@/lib/regions";
import { useApp } from "@/lib/store";
import {
  MemoryArray,
  KernelLanes,
  L2Cache,
  PCIeEdge,
  RegisterFile,
  SMArray,
} from "./Blocks";
import { CameraRig } from "./CameraRig";
import { DieSurface } from "./DieSurface";
import { Interconnect } from "./Interconnect";
import { BondWires, CapacitorField, DieRim } from "./parts";

/** A light that rides along with whatever the camera is inspecting. */
function FocusLight({
  focusRef,
  color,
}: {
  focusRef: React.RefObject<THREE.Vector3>;
  color: string;
}) {
  const light = useRef<THREE.PointLight>(null);
  const target = useRef(new THREE.Color());
  useFrame((_, dt) => {
    const l = light.current;
    if (!l) return;
    const f = focusRef.current;
    l.position.set(
      damp(l.position.x, f.x, 4, dt),
      damp(l.position.y, f.y + 3.4, 4, dt),
      damp(l.position.z, f.z, 4, dt),
    );
    l.color.lerp(target.current.set(color), 1 - Math.exp(-3 * dt));
  });
  return (
    <pointLight
      ref={light}
      position={[0, 6, 0]}
      intensity={20}
      distance={17}
      decay={1.9}
    />
  );
}

/** The void the package floats in: a receding grid that sells the altitude. */
function Void() {
  const geo = useMemo(() => {
    const pts: number[] = [];
    const span = 130;
    const step = 5;
    for (let i = -span; i <= span; i += step) {
      pts.push(-span, 0, i, span, 0, i);
      pts.push(i, 0, -span, i, 0, span);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);

  return (
    <lineSegments geometry={geo} position-y={-16}>
      <lineBasicMaterial
        color="#0d2338"
        transparent
        opacity={0.5}
        toneMapped={false}
      />
    </lineSegments>
  );
}

function Ready() {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    useApp.getState().setReady();
  });
  return null;
}

function World({ reducedMotion }: { reducedMotion: boolean }) {
  const region = useApp((s) => s.region);
  const focusRef = useRef(new THREE.Vector3(0, 0, 0));
  const accent = REGIONS[region].color;

  return (
    <>
      <CameraRig focusRef={focusRef} reducedMotion={reducedMotion} />
      <Ready />

      <fogExp2 attach="fog" args={["#04060b", 0.0125]} />
      <color attach="background" args={["#04060b"]} />

      <ambientLight intensity={0.45} color="#1e3a52" />
      <hemisphereLight
        intensity={0.5}
        color="#2b4d6b"
        groundColor="#050810"
      />
      <directionalLight
        position={[14, 28, 16]}
        intensity={1.15}
        color="#cfe4ff"
      />
      <directionalLight
        position={[-22, 10, -24]}
        intensity={0.5}
        color="#2b6ea8"
      />
      <FocusLight focusRef={focusRef} color={accent} />

      <Void />
      <DieRim />
      <DieSurface focusRef={focusRef} color={accent} />
      <CapacitorField />
      <BondWires />
      <Interconnect />

      <MemoryArray />
      <KernelLanes />
      <SMArray />
      <L2Cache />
      <RegisterFile />
      <PCIeEdge />
    </>
  );
}

export default function Scene({ reducedMotion }: { reducedMotion: boolean }) {
  const [dpr, setDpr] = useState(1.5);

  return (
    <Canvas
      dpr={dpr}
      camera={{ position: [0.5, 34, 44], fov: 42, near: 0.5, far: 260 }}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        alpha: false,
      }}
      // R3F defaults to touch-action:none, which would kill scrolling on
      // touch devices now that the canvas covers the viewport.
      style={{ touchAction: "pan-y" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
    >
      <PerformanceMonitor
        onIncline={() => setDpr(Math.min(2, window.devicePixelRatio))}
        onDecline={() => setDpr(1)}
      />

      <World reducedMotion={reducedMotion} />

      <EffectComposer multisampling={0}>
        <Bloom
          intensity={0.85}
          luminanceThreshold={0.3}
          luminanceSmoothing={0.55}
          mipmapBlur
          radius={0.7}
        />
        <ChromaticAberration
          blendFunction={BlendFunction.NORMAL}
          offset={new THREE.Vector2(0.0007, 0.0005)}
          radialModulation={false}
          modulationOffset={0}
        />
        <Vignette eskil={false} offset={0.22} darkness={0.85} />
        <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.5} />
      </EffectComposer>
    </Canvas>
  );
}
