import { EXPERIENCE, SKILL_CLUSTERS } from "./data";
import { MEM_ROWS, type RegionId } from "./regions";

/**
 * The scroll track.
 *
 * The page is one long flight over the die. Scroll position maps onto this
 * list of stops, and the camera interpolates continuously between them — so
 * there is no "jump to section", only travel.
 */

export type Stop = { region: RegionId; focus: number };

export const STOPS: Stop[] = [
  { region: "host", focus: 0 },
  { region: "cache", focus: 0 },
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

/** How tall each stop is, as a fraction of the viewport. */
export const STOP_HEIGHT = 0.88;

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
