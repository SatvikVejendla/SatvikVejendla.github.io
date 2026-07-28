import { EXPERIENCE, SKILL_CLUSTERS } from "./data";
import { MEM_ROWS, type RegionId } from "./regions";

/**
 * The scroll track.
 *
 * The page is one long flight over the die. Scroll position maps onto this
 * list of stops, and the camera interpolates continuously between them — so
 * there is no "jump to section", only travel.
 *
 * `weight` stretches how much scroll a stop owns (default 1). Education is
 * a hair longer than a single beat without needing a duplicate stop.
 */

export type Stop = { region: RegionId; focus: number; weight?: number };

export const STOPS: Stop[] = [
  { region: "host", focus: 0 },
  { region: "cache", focus: 0, weight: 1.5 },
  ...EXPERIENCE.map((_, i) => ({ region: "kernels" as RegionId, focus: i })),
  // Projects advance a row of three at a time, not one at a time.
  ...Array.from({ length: MEM_ROWS }, (_, r) => ({
    region: "memory" as RegionId,
    focus: r,
  })),
  ...SKILL_CLUSTERS.map((_, i) => ({ region: "sm" as RegionId, focus: i })),
  { region: "registers", focus: 0 },
  { region: "io", focus: 0 },
];

export const LAST_STOP = STOPS.length - 1;

export function stopWeight(s: Stop) {
  return s.weight ?? 1;
}

/** Cumulative position of each stop (stop 0 at 0). */
export const STOP_POS: number[] = (() => {
  const pos: number[] = [0];
  for (let i = 1; i < STOPS.length; i++) {
    // A heavier stop widens both the approach into it and the exit out of it.
    const span =
      (stopWeight(STOPS[i - 1]) + stopWeight(STOPS[i])) / 2;
    pos.push(pos[i - 1] + span);
  }
  return pos;
})();

/** Full track length, including the last stop's dwell. */
export const TRACK_LENGTH =
  STOP_POS[LAST_STOP] + stopWeight(STOPS[LAST_STOP]);

/** How tall one weight unit is, as a fraction of the viewport. */
export const STOP_HEIGHT = 0.88;

/** Map a track unit in [0, STOP_POS[LAST_STOP]] onto a continuous stop index. */
export function progressFromUnit(u: number): number {
  const end = STOP_POS[LAST_STOP];
  if (u <= 0) return 0;
  if (u >= end) return LAST_STOP;
  for (let i = 0; i < LAST_STOP; i++) {
    const a = STOP_POS[i];
    const b = STOP_POS[i + 1];
    if (u <= b) {
      const span = b - a;
      return i + (span <= 0 ? 0 : (u - a) / span);
    }
  }
  return LAST_STOP;
}

/** Index of the first stop belonging to a region. */
export function firstStopOf(region: RegionId) {
  return STOPS.findIndex((s) => s.region === region);
}

/** Index of the stop for a specific item. */
export function stopFor(region: RegionId, focus = 0) {
  const i = STOPS.findIndex((s) => s.region === region && s.focus === focus);
  return i === -1 ? firstStopOf(region) : i;
}

/** Inclusive [start, end] stop indices covered by a region. */
export function rangeOf(region: RegionId): [number, number] {
  const start = firstStopOf(region);
  let end = start;
  while (end + 1 < STOPS.length && STOPS[end + 1].region === region) end++;
  return [start, end];
}

/** Total scroll weight owned by a region (drives HUD segment width). */
export function weightOf(region: RegionId) {
  const [start, end] = rangeOf(region);
  let w = 0;
  for (let i = start; i <= end; i++) w += stopWeight(STOPS[i]);
  return w;
}

/**
 * Live scroll state, deliberately outside React.
 *
 * The render loop reads this every frame; pushing it through component state
 * would re-render the entire tree on every scroll event.
 */
export const scroll = {
  /** Continuous position along the track, in stop units. */
  progress: 0,
  /** 1 when parked on a stop, 0 mid-transition. Drives content opacity. */
  settle: 1,
};
