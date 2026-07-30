import { EXPERIENCE } from "./data";
import { MEM_ROWS, type RegionId } from "./regions";

/**
 * The scroll track.
 *
 * The page is one long flight over the die. Scroll position maps onto this
 * list of stops, and the camera interpolates continuously between them — so
 * there is no "jump to section", only travel.
 *
 * `weight` scales the span *between two stops of the same region*, so it sets
 * how far you scroll to step from one lane, row or cluster to the next.
 *
 * `pad` is extra scroll a stop holds on both sides, and unlike `weight` it
 * applies across region crossings too. A region with a single stop — Education,
 * Skills, Off-Clock — sits between two crossings, so its span is entirely
 * CROSSING_SPAN and `weight` has no effect on it whatsoever. `pad` is the only
 * way to give those sections room to dwell.
 */

export type Stop = {
  region: RegionId;
  focus: number;
  weight?: number;
  pad?: number;
};

export const STOPS: Stop[] = [
  { region: "host", focus: 0 },
  { region: "cache", focus: 0, pad: 0.4 },
  ...EXPERIENCE.map((_, i) => ({
    region: "kernels" as RegionId,
    focus: i,
    weight: 0.5,
  })),
  // Projects advance a row of three at a time, not one at a time.
  ...Array.from({ length: MEM_ROWS }, (_, r) => ({
    region: "memory" as RegionId,
    focus: r,
    weight: 0.7,
  })),
  // Skills is one stop, not one per cluster: you explore it by hovering the
  // grid, which aims the camera, so scrolling through it would fight that.
  { region: "sm", focus: 0, pad: 0.267 },
  { region: "registers", focus: 0, pad: 0.267 },
  { region: "io", focus: 0 },
];

export const LAST_STOP = STOPS.length - 1;

/**
 * Regions whose within-region steps swap content outright instead of fading.
 *
 * The fade exists to hide a content swap while the camera crosses the die.
 * Stepping between two lanes barely moves the camera, so fading out and back
 * in just reads as lag. Crossings into another region always fade, whatever
 * is listed here.
 */
export const INSTANT_WITHIN: RegionId[] = ["kernels"];

/**
 * Portrait viewports read the whole memory array from one pose — every bank is
 * on screen at once, so walking a row at a time would be four scrolls that
 * change nothing. The stops stay in the list, keeping every index, range and
 * HUD segment intact; they simply collapse onto one position, so the region
 * costs a crossing to enter and a crossing to leave and nothing in between.
 */
let flatMemory = false;

export function setFlatMemory(v: boolean) {
  if (v === flatMemory) return false;
  flatMemory = v;
  rebuild();
  return true;
}

export function isMemoryFlat() {
  return flatMemory;
}

/**
 * What a collapsed memory stop still costs. Zero read as too brisk — the
 * section went by in a single flick — so the rows keep a fraction of their
 * span. The camera holds still through all of it, so this is dwell on one
 * view rather than travel between four.
 */
const FLAT_MEMORY_WEIGHT = 0.09;

export function stopWeight(s: Stop) {
  if (flatMemory && s.region === "memory") return FLAT_MEMORY_WEIGHT;
  return s.weight ?? 1;
}

export function stopPad(s: Stop) {
  if (flatMemory && s.region === "memory") return 0;
  return s.pad ?? 0;
}

/**
 * Scroll spent crossing from one region into the next.
 *
 * Much cheaper than a step *within* a region: the camera has the whole die to
 * cross, but the content has already faded out, so there is nothing to read on
 * the way. Charging a full beat for it just made the gaps between sections
 * feel like dead scroll. Lower this to whip between sections faster.
 */
export const CROSSING_SPAN = 0.4;

/**
 * Cumulative position of each stop (stop 0 at 0), and the full track length
 * including the last stop's dwell. Both are rebuilt in place when the memory
 * region collapses, so every module holding a reference sees the new figures.
 */
export const STOP_POS: number[] = [];
export const track = { length: 0 };

function rebuild() {
  STOP_POS.length = 0;
  STOP_POS.push(0);
  for (let i = 1; i < STOPS.length; i++) {
    // A heavier stop widens both the approach into it and the exit out of it,
    // but only while travelling inside a single region.
    const base =
      STOPS[i].region === STOPS[i - 1].region
        ? (stopWeight(STOPS[i - 1]) + stopWeight(STOPS[i])) / 2
        : CROSSING_SPAN;
    // Padding widens the span on both sides of the stop that asked for it.
    const span = base + stopPad(STOPS[i - 1]) + stopPad(STOPS[i]);
    STOP_POS.push(STOP_POS[i - 1] + span);
  }
  track.length =
    STOP_POS[LAST_STOP] +
    stopWeight(STOPS[LAST_STOP]) +
    stopPad(STOPS[LAST_STOP]);
}

rebuild();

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
  /** True while the span under way joins two different regions. */
  crossing: false,
};
