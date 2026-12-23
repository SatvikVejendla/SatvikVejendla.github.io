"use client";

import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Bloom,
  EffectComposer,
  Noise,
  ToneMapping,
  Vignette,
} from "@react-three/postprocessing";
import { BlendFunction, type EffectComposer as Composer, ToneMappingMode } from "postprocessing";
import { memo, type RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { cam } from "@/lib/anchors";
import { gpuTier } from "@/lib/gpu";
import { power } from "@/lib/power";
import { makeRoutes } from "@/lib/routes";
import { useApp } from "@/lib/store";
import { CameraRig } from "./CameraRig";
import { Heat } from "./Heat";
import { Selector } from "./Selector";
import { Package } from "./Package";
import { Power, STUDIO } from "./Power";
import { Pulses } from "./Pulses";
import { makeTextures } from "./textures";
import { Warm } from "./Warm";

/** The key light and its shadow frustum follow the shot around the board. */
function KeyLight() {
  const ref = useRef<THREE.DirectionalLight>(null);
  useFrame(() => {
    const l = ref.current;
    if (!l) return;
    l.position.set(cam.tx - 16, 30, cam.tz + 14);
    l.target.position.set(cam.tx, 0, cam.tz);
    l.target.updateMatrixWorld();
    l.intensity = 1.5 * power.level * (1 + 0.5 * power.home);
    const r = Math.min(70, Math.max(26, cam.dist * 0.55));
    const c = l.shadow.camera;
    if (c.right !== r) {
      c.left = -r;
      c.right = r;
      c.top = r;
      c.bottom = -r;
      c.updateProjectionMatrix();
    }
  });
  return (
    <directionalLight
      ref={ref}
      intensity={1.5}
      color="#fff4ea"
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-bias={-0.0004}
      shadow-normalBias={0.03}
      shadow-camera-near={1}
      shadow-camera-far={90}
    />
  );
}

/** Marks the store ready once a real frame has been drawn. */
function Ready() {
  const n = useRef(0);
  useFrame(() => {
    if (++n.current === 3) useApp.getState().set({ ready: true });
  });
  return null;
}

/** Memoised: re-rendering it would shoot and filter the environment all over again. */
const World = memo(function World({ low, composer, onWarm }: { low: boolean; composer: RefObject<Composer | null>; onWarm: () => void }) {
  const routes = useMemo(() => makeRoutes(), []);
  const tex = useMemo(() => makeTextures(routes, low), [routes, low]);

  return (
    <>
      <color attach="background" args={["#050506"]} />
      <fogExp2 attach="fog" args={["#050506", 0.008]} />

      <Environment resolution={256} frames={1} environmentIntensity={STUDIO}>
        {/* Overhead softbox */}
        <Lightformer form="rect" intensity={1.6} color="#ffffff" scale={[40, 16]} position={[0, 22, 2]} rotation-x={Math.PI / 2} />
        {/* Warm strip, camera left */}
        <Lightformer form="rect" intensity={3} color="#ffd9c4" scale={[30, 1.6]} position={[-24, 7, -6]} rotation-y={Math.PI / 2} />
        {/* Cool strip, camera right */}
        <Lightformer form="rect" intensity={2.4} color="#c9dcff" scale={[30, 1.6]} position={[24, 6, 10]} rotation-y={-Math.PI / 2} />
        {/* Low front kicker for the die's clearcoat */}
        <Lightformer form="rect" intensity={1.4} color="#ffffff" scale={[24, 3]} position={[0, 3, 26]} />
        <Lightformer form="ring" intensity={1.2} color="#ff6a2c" scale={10} position={[0, 6, -28]} />
        {/* Broad horizon panels all the way round, so the die's clearcoat
            catches a sheen from whichever side a room looks at it. */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2 + 0.4;
          return (
            <Lightformer
              key={i}
              form="rect"
              intensity={i % 2 ? 0.55 : 0.9}
              color={i === 3 ? "#ffd2b8" : "#e8eeff"}
              scale={[34, 12]}
              position={[Math.sin(a) * 34, 15, Math.cos(a) * 34]}
              target={[0, 0, 0]}
            />
          );
        })}
      </Environment>

      <Power routes={routes} tex={tex} />
      <ambientLight intensity={0.08} />
      <KeyLight />

      <Package tex={tex} />
      <Heat tex={tex} />
      <Selector />
      <Pulses routes={routes} />

      <CameraRig />
      <Ready />
      <Warm tex={tex} composer={composer} onDone={onWarm} />
    </>
  );
});

/** Part markings are drawn with the page's fonts, so wait for them. */
function useFonts() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    const display = css.getPropertyValue("--font-archivo").trim();
    const mono = css.getPropertyValue("--font-plex-mono").trim();
    const loads = [
      display && document.fonts.load(`800 40px ${display}`),
      mono && document.fonts.load(`500 20px ${mono}`),
    ].filter(Boolean);
    const timeout = new Promise((r) => setTimeout(r, 2500));
    Promise.race([Promise.all(loads), timeout]).finally(() => setOk(true));
  }, []);
  return ok;
}

export default function Scene() {
  const fonts = useFonts();
  const [tier] = useState(gpuTier);
  const low = tier === "low";
  const [dpr, setDpr] = useState(low ? 0.75 : 1.5);
  const [ms, setMs] = useState(low ? 0 : 4);
  // Nothing is drawn until the shaders are in: the first frame would stall on them.
  const [warm, setWarm] = useState(false);
  const composer = useRef<Composer>(null);
  const onWarm = useCallback(() => setWarm(true), []);

  return (
    <Canvas
      frameloop={warm ? "always" : "never"}
      dpr={dpr}
      // three now turns "soft" into this on the first frame, rebuilding every shader.
      shadows={low ? false : "percentage"}
      camera={{ position: [0, 60, 80], fov: 30, near: 0.5, far: 900 }}
      gl={{ antialias: false, powerPreference: "high-performance", alpha: false, stencil: false }}
      style={{ touchAction: "none" }}
      onCreated={({ gl }) => {
        const el = gl.domElement;
        let timer: ReturnType<typeof setTimeout> | undefined;
        el.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          // A renderer torn down on unmount loses its context on purpose.
          if (!el.isConnected) return;
          // Otherwise give the browser a moment to hand it back.
          timer = setTimeout(() => {
            if (el.isConnected) useApp.getState().set({ fault: true });
          }, 2500);
        });
        el.addEventListener("webglcontextrestored", () => clearTimeout(timer));
      }}
    >
      <PerformanceMonitor
        onIncline={() => !low && setDpr(Math.min(2, window.devicePixelRatio))}
        onDecline={() => {
          setDpr(1);
          setMs(0);
        }}
      />
      {fonts && <World low={low} composer={composer} onWarm={onWarm} />}
      <EffectComposer ref={composer} multisampling={ms} enableNormalPass={false}>
        <Bloom intensity={0.9} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur radius={0.72} />
        <Vignette eskil={false} offset={0.28} darkness={0.72} />
        <ToneMapping mode={ToneMappingMode.AGX} />
        {/* Grain goes on after tone mapping: soft light takes a square root, and
            brand paint (see agx.ts) is rendered with negative channels before it. */}
        <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.22} />
      </EffectComposer>
    </Canvas>
  );
}
