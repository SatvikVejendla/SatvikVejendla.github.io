"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { damp, lerp } from "@/lib/anim";
import { cam, screen } from "@/lib/anchors";
import { ANCHORS } from "@/lib/chip";
import { nav } from "@/lib/nav";
import { useApp } from "@/lib/store";
import { INTRO_POSE, VIEWS, type Pose } from "@/lib/views";

const D2R = Math.PI / 180;
const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Orbital camera. The pose between two rooms is interpolated in orbit space
 * (target, distance, azimuth, elevation) and lifted in the middle of the
 * flight, so the camera swings over the package. The real camera chases that
 * pose with a damped spring, which also turns every hard jump (the first
 * frame, a mid-flight change of destination) into a glide.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);

  const cur = useRef<Pose>({ ...INTRO_POSE, target: [...INTRO_POSE.target] });
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  const v = useRef(new THREE.Vector3());

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.current.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);

  /* eslint-disable react-hooks/immutability */
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const narrow = size.width / size.height < 0.9;
    const key = narrow ? "narrow" : "wide";
    const a = VIEWS[nav.from][key];
    const b = VIEWS[nav.to][key];
    const t = smooth(Math.min(1, Math.max(0, nav.t)));

    const booted = useApp.getState().booted;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let azB = b.az;
    while (azB - a.az > 180) azB -= 360;
    while (azB - a.az < -180) azB += 360;

    const lift = Math.sin(Math.PI * t);
    const hop = Math.min(nav.hop, 4);
    const want: Pose = {
      target: [
        lerp(a.target[0], b.target[0], t),
        lerp(a.target[1], b.target[1], t),
        lerp(a.target[2], b.target[2], t),
      ],
      dist: lerp(a.dist, b.dist, t) + lift * (3 + hop * 3.5),
      az: lerp(a.az, azB, t),
      el: lerp(a.el, b.el, t) + lift * (4 + hop * 2),
      fov: lerp(a.fov, b.fov, t),
      fx: lerp(a.fx, b.fx, t),
      fy: lerp(a.fy, b.fy, t),
    };

    // Until the loader lifts, hold far out; then the spring flies us in.
    const target = booted ? want : INTRO_POSE;
    const c = cur.current;
    const k = booted ? 3.2 : 30;

    for (let i = 0; i < 3; i++) c.target[i] = damp(c.target[i], target.target[i], k, dt);
    c.dist = damp(c.dist, target.dist, k * 0.85, dt);
    while (target.az - c.az > 180) c.az += 360;
    while (target.az - c.az < -180) c.az -= 360;
    c.az = damp(c.az, target.az, k, dt);
    c.el = damp(c.el, target.el, k, dt);
    c.fov = damp(c.fov, target.fov, k, dt);
    c.fx = damp(c.fx, target.fx, k, dt);
    c.fy = damp(c.fy, target.fy, k, dt);

    // Pointer parallax and a slow breath, so the frame is never dead still.
    const p = pointer.current;
    p.sx = damp(p.sx, reduced ? 0 : p.x, 2.5, dt);
    p.sy = damp(p.sy, reduced ? 0 : p.y, 2.5, dt);
    const time = state.clock.elapsedTime;
    const breath = reduced ? 0 : 1;
    const az = (c.az + p.sx * 2.4 + Math.sin(time * 0.21) * 0.8 * breath) * D2R;
    const el = (c.el - p.sy * 1.6 + Math.sin(time * 0.33) * 0.5 * breath) * D2R;

    camera.position.set(
      c.target[0] + c.dist * Math.cos(el) * Math.sin(az),
      c.target[1] + c.dist * Math.sin(el),
      c.target[2] + c.dist * Math.cos(el) * Math.cos(az),
    );
    camera.lookAt(c.target[0], c.target[1], c.target[2]);
    camera.fov = c.fov + (narrow ? 4 : 0);
    camera.setViewOffset(
      size.width,
      size.height,
      c.fx * size.width,
      c.fy * size.height,
      size.width,
      size.height,
    );
    camera.updateMatrixWorld();

    cam.az = ((c.az % 360) + 360) % 360;
    cam.el = c.el;
    cam.dist = c.dist;

    // Project DOM anchors.
    for (const id in ANCHORS) {
      const w = ANCHORS[id];
      v.current.set(w[0], w[1], w[2]).project(camera);
      const o = screen[id] ?? (screen[id] = { x: 0, y: 0, on: false });
      o.x = (v.current.x * 0.5 + 0.5) * size.width;
      o.y = (-v.current.y * 0.5 + 0.5) * size.height;
      o.on = v.current.z < 1;
    }
  });
  /* eslint-enable react-hooks/immutability */

  return null;
}
