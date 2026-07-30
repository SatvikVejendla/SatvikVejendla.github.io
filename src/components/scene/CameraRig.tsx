"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { damp, lerp, smoothstep } from "@/lib/anim";
import { LAST_STOP, STOPS, scroll } from "@/lib/journey";
import { REGIONS } from "@/lib/regions";
import { useApp } from "@/lib/store";

/**
 * One continuous flight, driven by page scroll.
 *
 * Scroll position indexes into the stop list; the camera interpolates between
 * the two straddling poses and bows upward in the middle of long hops, so a
 * jump across the die arcs over it instead of ploughing through. A light damp
 * on top keeps trackpad jitter out of the image without feeling detached.
 *
 * Nothing here animates on a timer. Stop scrolling and the frame stops dead.
 */
export function CameraRig({
  focusRef,
}: {
  /** Written each frame so the substrate shader knows where attention is. */
  focusRef: React.RefObject<THREE.Vector3>;
}) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  // Skills has a single stop, so its pose comes from whichever cluster the
  // pointer is over rather than from the stop's own focus.
  const smHover = useApp((s) => s.smHover);

  const pos = useRef(new THREE.Vector3(0.5, 26, 52));
  const look = useRef(new THREE.Vector3(0, 0, -1.5));
  const frame = useRef({ x: 0, y: -0.24 });

  /**
   * Last offset pushed to CSS, so the frame loop is not writing every tick.
   * Infinity rather than NaN: every comparison against NaN is false, which
   * would suppress the first write and leave the sentinel in place forever.
   */
  const written = useRef({ x: Infinity, y: Infinity });

  const scratch = useRef({
    a: new THREE.Vector3(),
    b: new THREE.Vector3(),
  });

  /* eslint-disable react-hooks/immutability */
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const tmp = scratch.current;

    /* ---- resolve the pose for the current scroll position ---------- */
    const p = Math.min(Math.max(scroll.progress, 0), LAST_STOP);
    const i0 = Math.floor(p);
    const i1 = Math.min(LAST_STOP, i0 + 1);
    const f = smoothstep(p - i0);

    const sa = STOPS[i0];
    const sb = STOPS[i1];
    const ra = REGIONS[sa.region];
    const rb = REGIONS[sb.region];
    const focusOf = (stop: typeof sa) =>
      stop.region === "sm" ? smHover : stop.focus;
    const wide = size.width / size.height > 1.05;
    const pa = ra.pose(focusOf(sa), !wide);
    const pb = rb.pose(focusOf(sb), !wide);

    tmp.a.set(pa.pos[0], pa.pos[1], pa.pos[2]);
    tmp.b.set(pb.pos[0], pb.pos[1], pb.pos[2]);

    // Bow the path so long hops travel over the die, not through it.
    const arc = Math.min(tmp.a.distanceTo(tmp.b) * 0.2, 6.5) * Math.sin(Math.PI * f);

    const wantX = lerp(tmp.a.x, tmp.b.x, f);
    const wantY = lerp(tmp.a.y, tmp.b.y, f) + arc;
    const wantZ = lerp(tmp.a.z, tmp.b.z, f);

    const lx = lerp(pa.target[0], pb.target[0], f);
    const ly = lerp(pa.target[1], pb.target[1], f);
    const lz = lerp(pa.target[2], pb.target[2], f);

    // Light damping: enough to absorb scroll jitter, not enough to feel laggy.
    pos.current.set(
      damp(pos.current.x, wantX, 9, dt),
      damp(pos.current.y, wantY, 9, dt),
      damp(pos.current.z, wantZ, 9, dt),
    );
    look.current.set(
      damp(look.current.x, lx, 11, dt),
      damp(look.current.y, ly, 11, dt),
      damp(look.current.z, lz, 11, dt),
    );

    focusRef.current.copy(look.current);

    // The camera only ever moves because the page scrolled. When the scroll
    // stops, the image is completely still.
    camera.position.copy(pos.current);
    camera.lookAt(look.current);

    /* ---- framing: leave room for whatever layout is on screen ------ */
    camera.fov = lerp(pa.fov, pb.fov, f) + (wide ? 0 : 7);

    // On narrow screens every layout becomes a bottom sheet, so the subject
    // always lifts rather than shifting sideways.
    const fx = wide ? lerp(ra.frame.x, rb.frame.x, f) : 0;
    const fy = wide ? lerp(ra.frame.y, rb.frame.y, f) : 0.2;
    frame.current.x = damp(frame.current.x, fx, 8, dt);
    frame.current.y = damp(frame.current.y, fy, 8, dt);

    const dx = frame.current.x * size.width;
    const dy = frame.current.y * size.height;
    camera.setViewOffset(size.width, size.height, dx, dy, size.width, size.height);

    // The view offset shifts what WebGL draws, but drei's <Html transform>
    // builds its CSS matrix from the view and projection matrices alone and
    // never sees it — so labels laid onto the die would sit the offset's own
    // distance away from their plates. Publish it for them to cancel out.
    // Narrow screens lift by a fixed fifth of the viewport, which is where
    // this was most obvious: 160px of drift on a phone.
    if (Math.abs(dx - written.current.x) > 0.1) {
      written.current.x = dx;
      document.documentElement.style.setProperty("--view-dx", `${dx}px`);
    }
    if (Math.abs(dy - written.current.y) > 0.1) {
      written.current.y = dy;
      document.documentElement.style.setProperty("--view-dy", `${dy}px`);
    }
  });
  /* eslint-enable react-hooks/immutability */

  return null;
}
