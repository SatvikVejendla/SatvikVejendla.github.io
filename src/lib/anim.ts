import type { Vector3 } from "three";

/**
 * Frame-rate independent exponential smoothing.
 * `lambda` is roughly "how many e-folds per second" — higher is snappier.
 */
export function damp(current: number, target: number, lambda: number, dt: number) {
  return target + (current - target) * Math.exp(-lambda * dt);
}

export function dampVec(
  current: Vector3,
  tx: number,
  ty: number,
  tz: number,
  lambda: number,
  dt: number,
) {
  current.x = damp(current.x, tx, lambda, dt);
  current.y = damp(current.y, ty, lambda, dt);
  current.z = damp(current.z, tz, lambda, dt);
  return current;
}

export const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Deterministic hash → [0, 1). Keeps procedural geometry stable across reloads. */
export function hash(n: number) {
  const s = Math.sin(n * 127.1) * 43758.5453123;
  return s - Math.floor(s);
}

export const smoothstep = (t: number) => t * t * (3 - 2 * t);
