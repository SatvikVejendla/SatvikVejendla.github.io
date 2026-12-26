"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { damp, lerp } from "@/lib/anim";
import { cam, screen } from "@/lib/anchors";
import { ANCHORS, PORT } from "@/lib/chip";
import { nav } from "@/lib/nav";
import { useApp } from "@/lib/store";
import { INTRO_POSE, VIEWS, type Pose } from "@/lib/views";

const D2R = Math.PI / 180;

/** Screen-space step between two world points, in pixels. */
const A = new THREE.Vector3();
const B = new THREE.Vector3();
function step(camera: THREE.Camera, w: number, h: number) {
  A.project(camera);
  B.project(camera);
  return { dx: ((B.x - A.x) / 2) * w, dy: (-(B.y - A.y) / 2) * h };
}

const copy = (p: Pose): Pose => ({ ...p, target: [...p.target] });

/** The part a room has selected, if any: the camera leans toward it. */
function selectedAnchor(id: string, s: ReturnType<typeof useApp.getState>) {
  const key =
    id === "work"
      ? `vrm-${s.job}`
      : id === "projects"
        ? `mem-${s.project}`
        : id === "skills"
          ? `gpc-${s.skill}`
          : id === "education" && s.school !== null
            ? `rom-${s.school}`
            : id === "life" && s.fav !== null
              ? `port-${s.fav}`
              : null;
  return key ? ANCHORS[key] : null;
}

function destination(i: number, width: number, aspect: number, s: ReturnType<typeof useApp.getState>): Pose {
  const narrow = aspect < 0.9;
  const phone = narrow && width < 768;
  const v = VIEWS[i];
  const p = copy(narrow ? { ...v.narrow, ...(phone && v.phone) } : v.wide);
  if (!narrow && v.fit) p.dist *= Math.min(1.5, Math.max(1, v.fit / aspect));
  const a = selectedAnchor(v.id, s);
  const f = (phone ? v.pfollow : undefined) ?? (narrow ? v.nfollow : undefined) ?? v.follow;
  if (a && v.tilt) {
    // Measured from the room's own centre, before the target leans over.
    const dx = a[0] - p.target[0];
    const dz = a[2] - p.target[2];
    // Like a card under your finger: a part on the left tips the view to the
    // right, a part at the back tips it toward you, and the centre rests flat.
    p.az -= dx * v.tilt;
    p.el += dz * v.tilt * 0.8;
  }
  if (a && f > 0) for (let k = 0; k < 3; k++) p.target[k] = lerp(p.target[k], a[k], f);
  return p;
}

/**
 * Orbital camera. A flight takes off from wherever the camera is (so a new
 * destination mid-flight never jumps), interpolates target, distance and
 * angles along the eased flight time, and climbs in the middle in proportion
 * to how far it travels. In a room it settles on the room's pose, leaning
 * toward the selected part.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const scene = useThree((s) => s.scene);

  const cur = useRef<Pose>(copy(INTRO_POSE));
  const start = useRef<Pose>(copy(INTRO_POSE));
  const seq = useRef(-1);
  const sway = useRef(1);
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
    const aspect = size.width / size.height;
    const s = useApp.getState();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const c = cur.current;

    if (nav.seq !== seq.current) {
      seq.current = nav.seq;
      start.current = copy(c);
    }

    let want: Pose;
    let k: number;
    if (!s.booted) {
      want = INTRO_POSE;
      k = 40;
    } else if (nav.anim) {
      const a = start.current;
      const b = destination(nav.to, size.width, aspect, s);
      const t = nav.t;
      let azB = b.az;
      while (azB - a.az > 180) azB -= 360;
      while (azB - a.az < -180) azB += 360;
      const travel = Math.hypot(a.target[0] - b.target[0], a.target[2] - b.target[2]);
      const lift = Math.sin(Math.PI * t);
      want = {
        target: [lerp(a.target[0], b.target[0], t), lerp(a.target[1], b.target[1], t), lerp(a.target[2], b.target[2], t)],
        dist: lerp(a.dist, b.dist, t) + lift * travel * 0.38,
        az: lerp(a.az, azB, t),
        el: lerp(a.el, b.el, t) + lift * Math.min(14, travel * 0.22),
        fov: lerp(a.fov, b.fov, t),
        fx: lerp(a.fx, b.fx, t),
        fy: lerp(a.fy, b.fy, t),
      };
      k = 26;
    } else {
      want = destination(nav.from, size.width, aspect, s);
      k = 7;
    }

    for (let i = 0; i < 3; i++) c.target[i] = damp(c.target[i], want.target[i], k, dt);
    c.dist = damp(c.dist, want.dist, k, dt);
    while (want.az - c.az > 180) c.az += 360;
    while (want.az - c.az < -180) c.az -= 360;
    c.az = damp(c.az, want.az, k, dt);
    c.el = damp(c.el, want.el, k, dt);
    c.fov = damp(c.fov, want.fov, k, dt);
    c.fx = damp(c.fx, want.fx, k, dt);
    c.fy = damp(c.fy, want.fy, k, dt);

    // Pointer parallax and a slow breath, so the frame is never dead still.
    const p = pointer.current;
    p.sx = damp(p.sx, reduced ? 0 : p.x, 2.5, dt);
    p.sy = damp(p.sy, reduced ? 0 : p.y, 2.5, dt);
    const time = state.clock.elapsedTime;
    const breath = reduced ? 0 : 1;
    sway.current = damp(sway.current, VIEWS[s.view].sway ?? 1, 3, dt);
    const az = (c.az + (p.sx * 2 + Math.sin(time * 0.21) * 0.7 * breath) * sway.current) * D2R;
    const el = (c.el - p.sy * 1.4 + Math.sin(time * 0.33) * 0.45 * breath) * D2R;

    camera.position.set(
      c.target[0] + c.dist * Math.cos(el) * Math.sin(az),
      c.target[1] + c.dist * Math.sin(el),
      c.target[2] + c.dist * Math.cos(el) * Math.cos(az),
    );
    camera.lookAt(c.target[0], c.target[1], c.target[2]);
    camera.fov = c.fov;
    camera.setViewOffset(size.width, size.height, c.fx * size.width, c.fy * size.height, size.width, size.height);
    camera.updateMatrixWorld();

    // Fog scales with the shot, so the subject is always clear and the far
    // edge of the board always falls away into the dark.
    if (scene.fog instanceof THREE.FogExp2) scene.fog.density = 0.3 / Math.max(18, c.dist);

    cam.az = ((c.az % 360) + 360) % 360;
    cam.el = c.el;
    cam.dist = c.dist;
    cam.tx = c.target[0];
    cam.tz = c.target[2];

    for (const id in ANCHORS) {
      const w = ANCHORS[id];
      v.current.set(w[0], w[1], w[2]).project(camera);
      const o = screen[id] ?? (screen[id] = { x: 0, y: 0, on: false, rise: 0, lean: 0 });
      o.x = (v.current.x * 0.5 + 0.5) * size.width;
      o.y = (-v.current.y * 0.5 + 0.5) * size.height;
      o.on = v.current.z < 1 && Math.abs(v.current.x) < 1.1 && Math.abs(v.current.y) < 1.1;
      if (o.on && id.startsWith("port-")) {
        A.set(w[0], w[1], w[2] - PORT.w / 2);
        B.set(w[0], w[1], w[2] + PORT.w / 2);
        const across = step(camera, size.width, size.height);
        A.set(w[0], w[1] + PORT.h / 2, w[2]);
        B.set(w[0], w[1] - PORT.h / 2, w[2]);
        const down = step(camera, size.width, size.height);
        // Mid-flight a port can be edge-on; only its own room needs these exact.
        o.rise = THREE.MathUtils.clamp(across.dy / Math.max(1, Math.abs(across.dx)), -0.3, 0.3);
        o.lean = THREE.MathUtils.clamp(down.dx / Math.max(1, Math.abs(down.dy)), -0.3, 0.3);
      } else if (o.on && /^(lane|rom|gpc)-/.test(id)) {
        A.set(w[0] - 2, w[1], w[2]);
        B.set(w[0] + 2, w[1], w[2]);
        const across = step(camera, size.width, size.height);
        A.set(w[0], w[1], w[2] - 2);
        B.set(w[0], w[1], w[2] + 2);
        const toward = step(camera, size.width, size.height);
        o.rise = THREE.MathUtils.clamp(across.dy / Math.max(1, Math.abs(across.dx)), -0.5, 0.5);
        o.lean = THREE.MathUtils.clamp(toward.dx / Math.max(1, Math.abs(toward.dy)), -0.5, 0.5);
      }
    }
  });
  /* eslint-enable react-hooks/immutability */

  return null;
}
