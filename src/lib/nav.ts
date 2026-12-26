"use client";

import { clamp } from "./anim";
import { cycle } from "./cycle";
import { useApp } from "./store";
import { VIEWS, VIEW_INDEX, type ViewId } from "./views";

/**
 * Room-to-room navigation.
 *
 * The page never scrolls. The site is always in a room, or on a timed flight
 * from one room to the next: `from` → `to`, with `t` easing 0 → 1. Every input
 * (a scroll gesture, a key, the dock, a part on the board, the palette) asks
 * for exactly one flight, and one scroll gesture is one room, however long
 * the trackpad's inertia keeps sending events.
 *
 * Lives outside React: the camera and the room cross-fade read it every frame,
 * and only changes of `from`, `to` or the nearest room reach the store.
 */

export const nav = {
  from: 0,
  to: 0,
  t: 0,
  anim: null as null | { start: number; dur: number },
  /** Bumped on every new flight, so the camera knows to take off from where it is. */
  seq: 0,
};

const LAST = VIEWS.length - 1;
const reduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

function publish() {
  const s = useApp.getState();
  const view = nav.t >= 0.5 ? nav.to : nav.from;
  if (s.from !== nav.from || s.to !== nav.to || s.view !== view) s.set({ from: nav.from, to: nav.to, view });
}

function writeHash(i: number) {
  const id = VIEWS[i].id;
  const hash = id === "index" ? "" : `#${id}`;
  if (location.hash !== hash) history.replaceState(null, "", hash || location.pathname + location.search);
}

/** Flight time grows with the distance flown across the board. */
function duration(a: number, b: number) {
  const p = VIEWS[a].wide.target;
  const q = VIEWS[b].wide.target;
  const d = Math.hypot(p[0] - q[0], p[2] - q[2]) + Math.abs(VIEWS[a].wide.dist - VIEWS[b].wide.dist) * 0.5;
  return clamp(380 + d * 2.6, 380, 760);
}

/** Fly to a room. Safe mid-flight: the camera takes off from wherever it is. */
export function goTo(i: number) {
  i = clamp(i, 0, LAST);
  const here = nav.anim ? (nav.t >= 0.5 ? nav.to : nav.from) : nav.from;
  if (!nav.anim && i === nav.from) return;
  if (nav.anim && i === nav.to) return;
  nav.from = here;
  nav.to = i;
  nav.t = 0;
  nav.seq++;
  nav.anim = { start: performance.now(), dur: reduced() ? 1 : duration(here, i) };
  publish();
}

export const goToId = (id: ViewId) => goTo(VIEW_INDEX[id]);

export function step(dir: 1 | -1) {
  goTo((nav.anim ? nav.to : nav.from) + dir);
}

/** The first flight in, from far above the card to the room in the URL. */
export function introFlight() {
  nav.to = nav.from;
  nav.t = 0;
  nav.seq++;
  nav.anim = { start: performance.now(), dur: reduced() ? 1 : 1600 };
}

/** Advance the flight. Called once per animation frame. */
export function tick(now: number) {
  const a = nav.anim;
  if (!a) return;
  const k = clamp((now - a.start) / a.dur, 0, 1);
  nav.t = ease(k);
  if (k >= 1) {
    nav.from = nav.to;
    nav.t = 0;
    nav.anim = null;
    writeHash(nav.from);
  }
  publish();
}

/* ------------------------------------------------------------------ *
 * Input
 * ------------------------------------------------------------------ */

/** Is the event inside something that should scroll natively instead? */
function scrollsNatively(target: EventTarget | null, dy: number) {
  let el = target as HTMLElement | null;
  while (el && el !== document.body) {
    if (el.dataset?.scroll !== undefined) {
      const max = el.scrollHeight - el.clientHeight;
      if (max > 1) {
        if (dy > 0 && el.scrollTop < max - 1) return true;
        if (dy < 0 && el.scrollTop > 1) return true;
      }
    }
    el = el.parentElement;
  }
  return false;
}

/**
 * One gesture, one room. A gesture is a run of wheel events with no gap
 * longer than 200ms, and it flies once it has travelled 36px. Two things
 * need more care than that, both of them on a Mac:
 *
 * - A mouse. Windows sends about 100px a notch, but macOS scales a notch by
 *   how fast the wheel turns, down to 4px. So a few events followed by quiet
 *   are a notch, whatever their size: a trackpad never sends so few.
 * - Trackpad inertia, which keeps a gesture alive for a second or more. A
 *   swell after it has died down is a new push. Both the size of the events
 *   and the pace (px/ms) have to swell: a dropped frame merges events, which
 *   raises the size alone, and an unevenly turned wheel raises the pace alone.
 */
const wheel = {
  last: 0,
  dir: 0,
  acc: 0,
  count: 0,
  locked: false,
  at: 0,
  hist: [] as { a: number; gap: number }[],
  peak: 0,
  lowSize: Infinity,
  lowPace: Infinity,
  quiet: 0,
};

/** Start counting towards a flight afresh. */
function unlock() {
  wheel.acc = 0;
  wheel.count = 0;
  wheel.locked = false;
}

function fly() {
  step(wheel.dir as 1 | -1);
  wheel.locked = true;
  wheel.at = wheel.last;
  wheel.peak = 0;
  wheel.lowSize = wheel.lowPace = Infinity;
}

/** Has the gesture died down since its flight, and then picked up again? */
function swelled() {
  const total = wheel.hist.reduce((n, h) => n + h.a, 0);
  const size = total / wheel.hist.length;
  const pace = total / Math.max(1, wheel.hist.reduce((n, h) => n + h.gap, 0));
  const up =
    wheel.last - wheel.at > 260 &&
    wheel.lowSize < wheel.peak * 0.4 &&
    size > 6 &&
    size > wheel.lowSize * 3 &&
    pace > wheel.lowPace * 3;
  // The lows only count from the peak on: before it, the push is still building.
  if (size >= wheel.peak) {
    wheel.peak = size;
    wheel.lowSize = wheel.lowPace = Infinity;
  }
  wheel.lowSize = Math.min(wheel.lowSize, size);
  wheel.lowPace = Math.min(wheel.lowPace, pace);
  return up;
}

function onQuiet() {
  if (wheel.locked || useApp.getState().palette) return;
  if (wheel.count <= 3 && wheel.acc >= 4) fly();
}

function onWheel(e: WheelEvent) {
  if (useApp.getState().palette) return;
  let dy = e.deltaY;
  if (e.deltaMode === 1) dy *= 16;
  if (e.deltaMode === 2) dy *= innerHeight;
  if (Math.abs(e.deltaX) > Math.abs(dy)) return; // horizontal: leave it to rails
  if (scrollsNatively(e.target, dy)) return;
  e.preventDefault();
  if (dy === 0) return;

  // When the event happened, not when a busy frame got round to it.
  const now = e.timeStamp;
  const a = Math.abs(dy);
  const dir = Math.sign(dy);
  const gap = now - wheel.last;
  if (gap > 200 || dir !== wheel.dir) {
    unlock();
    wheel.hist = [];
  }
  wheel.last = now;
  wheel.dir = dir;
  wheel.hist.push({ a, gap });
  if (wheel.hist.length > 3) wheel.hist.shift();

  if (wheel.locked && swelled()) unlock();
  if (wheel.locked) return;

  wheel.acc += a;
  wheel.count++;
  clearTimeout(wheel.quiet);
  if (wheel.acc >= 36) fly();
  else wheel.quiet = window.setTimeout(onQuiet, 80);
}

/**
 * Up and down change rooms, sideways changes what is picked inside one. `up`,
 * `down` and `rail`: whether a swipe that way had something to scroll when it began.
 */
let touch: { y: number; x: number; rail: boolean; up: boolean; down: boolean } | null = null;

function onTouchStart(e: TouchEvent) {
  const t = e.touches[0];
  touch = {
    x: t.clientX,
    y: t.clientY,
    rail: !!(e.target as HTMLElement | null)?.closest?.("[data-rail]"),
    // Asked now, not at the end: the swipe that reaches a panel's end only scrolls.
    up: scrollsNatively(e.target, 1),
    down: scrollsNatively(e.target, -1),
  };
}

function onTouchEnd(e: TouchEvent) {
  if (!touch || useApp.getState().palette) return;
  const t = e.changedTouches[0];
  const dy = touch.y - t.clientY;
  const dx = touch.x - t.clientX;
  const { rail } = touch;
  const scrolled = dy > 0 ? touch.up : touch.down;
  touch = null;
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    if (!rail) cycle(dx > 0 ? 1 : -1);
    return;
  }
  if (scrolled) return;
  if (Math.abs(dy) > 56 && Math.abs(dy) > Math.abs(dx) * 1.3) step(dy > 0 ? 1 : -1);
}

function onKey(e: KeyboardEvent) {
  const s = useApp.getState();
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    s.set({ palette: !s.palette });
    return;
  }
  if (s.palette) return;
  const el = e.target as HTMLElement | null;
  if (el?.closest?.("input, textarea, [contenteditable]")) return;
  if (e.key === "/") {
    e.preventDefault();
    s.set({ palette: true });
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (["ArrowDown", "PageDown", "j"].includes(e.key) || (e.key === " " && !e.shiftKey)) {
    e.preventDefault();
    step(1);
  } else if (["ArrowUp", "PageUp", "k"].includes(e.key) || (e.key === " " && e.shiftKey)) {
    e.preventDefault();
    step(-1);
  } else if (e.key === "Home") goTo(0);
  else if (e.key === "End") goTo(LAST);
  else if (/^[1-7]$/.test(e.key)) goTo(Number(e.key) - 1);
}

function fromHash() {
  const id = location.hash.slice(1) as ViewId;
  return id in VIEW_INDEX ? VIEW_INDEX[id] : 0;
}

/** Wire up input. Returns a cleanup. */
export function startNav() {
  nav.from = nav.to = fromHash();
  nav.t = 0;
  publish();

  const onHash = () => goTo(fromHash());

  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("touchend", onTouchEnd, { passive: true });
  window.addEventListener("keydown", onKey);
  window.addEventListener("hashchange", onHash);

  let raf = 0;
  const loop = (now: number) => {
    tick(now);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    clearTimeout(wheel.quiet);
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchend", onTouchEnd);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("hashchange", onHash);
  };
}

/** How visible room `i` is right now, 0..1. */
export function presence(i: number) {
  const { from, to, t } = nav;
  if (from === to) return i === from ? 1 : 0;
  const s = (x: number) => clamp(x, 0, 1) ** 2 * (3 - 2 * clamp(x, 0, 1));
  if (i === from) return 1 - s(t / 0.38);
  if (i === to) return s((t - 0.62) / 0.38);
  return 0;
}
