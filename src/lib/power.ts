import type { Group } from "./chip";

/**
 * The power-on. When a visit opens on the home page the board starts bare and
 * is put together part by part: the chip, then along the copper to the memory,
 * the ROMs, each role's block and the ports. Plain mutable data, stepped once a
 * frame by Power.tsx and read by whatever lights up.
 */
export const power = {
  /** Seconds into the sequence. Past END, everything is up. */
  t: 0,
  /** 0..1: how far the room lights have come up. */
  level: 1,
  /** 0..1: how much of the home page's own light is on. */
  home: 0,
  /** How far the chip's latest ripple has travelled out across the board. */
  ripple: -100,
};

export const END = 3.4;

/** Seconds the current takes to run down a trace to its part. */
export const RUN = 0.34;

/**
 * When a part pops up and comes on: the chip, the memory, the ROMs, then each
 * role from oldest to newest, which ends on the current one, and the ports.
 * A section comes up almost as one, then there is a beat before the next.
 */
export function comesOn(group: Group | null, i: number) {
  if (group === "skills") return 0.35 + i * 0.04;
  if (group === "projects") return 0.65 + i * 0.025;
  if (group === "education") return 1.14 + i * 0.05;
  if (group === "work") return 1.4 + (6 - i) * 0.03;
  if (group === "life") return 1.8 + i * 0.03;
  return 2.05;
}

/** The flash of a part coming on, dying away after. */
export function flash(group: Group, i: number) {
  if (power.t >= END) return 0;
  const since = power.t - comesOn(group, i);
  return since < 0 ? 0 : Math.exp(-since * 2.1);
}

/** How deep each kind of part has to sit to be out of sight under the board. */
const DEPTH: Record<Group, number> = { skills: 1.8, projects: 1.2, education: 1.2, work: 3.4, life: 3, contact: 0 };
const RISE = 0.15;
const SETTLE = 0.24;
/** How far past its place a part jumps before it drops back into it. */
const HOP = 2.4;

/**
 * How far a part is from its place on the board, below or above, or null
 * before its turn. It pops up through the board from underneath, jumps a
 * little clear of it and settles.
 */
export function height(group: Group, i: number): number | null {
  if (power.t >= END || group === "contact") return 0;
  // The chip comes up whole, not one cluster at a time.
  const s = power.t - comesOn(group, group === "skills" ? 0 : i);
  if (s < 0) return null;
  if (s < RISE) return HOP - (HOP + DEPTH[group]) * (1 - s / RISE) ** 2;
  return HOP * Math.max(0, 1 - ((s - RISE) / SETTLE) ** 2);
}

/** The ripple going by, `d` from the middle of the board. */
export const rippleAt = (d: number) => Math.exp(-(((d - power.ripple) / 4.5) ** 2));
