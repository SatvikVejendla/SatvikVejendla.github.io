"use client";

import { clamp } from "./anim";
import { useApp } from "./store";
import { VIEWS, VIEW_INDEX, type ViewId } from "./views";

/**
 * Room-to-room navigation.
 *
 * The page never scrolls. Instead the site is always "between" two rooms:
 * `from` and `to`, with `t` running 0 → 1 across the flight. Trackpad scroll
 * scrubs `t` directly, so the camera follows your fingers, and lets go into a
 * snap; a mouse notch, a key, the dock, a block on the die or the command
 * palette starts a timed flight instead.
 *
 * Lives outside React: the camera and the room cross-fade read it every frame,
 * and only changes of `from`, `to` or the nearest room reach the store.
 */

export const nav = {
  from: 0,
  to: 0,
  t: 0,
  anim: null as null | { start: number; t0: number; t1: number; dur: number },
  /** Ignore wheel input until it goes quiet (swallows trackpad inertia). */
  locked: false,
  lastWheel: 0,
  /** Number of rooms the current flight spans (for arcing long hops). */
  hop: 1,
};

const LAST = VIEWS.length - 1;
const reduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const easeInOut = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

function publish() {
  const s = useApp.getState();
  const view = nav.t >= 0.5 ? nav.to : nav.from;
  if (s.from !== nav.from || s.to !== nav.to || s.view !== view) {
    s.set({ from: nav.from, to: nav.to, view });
  }
}

function writeHash(i: number) {
  const id = VIEWS[i].id;
  const hash = id === "index" ? "" : `#${id}`;
  if (location.hash !== hash) {
    history.replaceState(null, "", hash || location.pathname + location.search);
  }
}

function commit() {
  nav.from = nav.to;
  nav.t = 0;
  nav.anim = null;
  nav.hop = 1;
  publish();
  writeHash(nav.from);
}

function animateTo(t1: number, dur: number) {
  nav.anim = { start: performance.now(), t0: nav.t, t1, dur: reduced() ? 1 : dur };
}

/** Fly to a room. Safe to call mid-flight: the camera is damped, so it glides. */
export function goTo(i: number) {
  i = clamp(i, 0, LAST);
  const here = nav.t >= 0.5 ? nav.to : nav.from;
  if (i === here && nav.t === 0) return;
  if (i === nav.to && nav.anim?.t1 === 1) return;
  nav.from = here;
  nav.to = i;
  nav.t = 0;
  nav.hop = Math.abs(i - here);
  if (i === here) {
    publish();
    return;
  }
  animateTo(1, 1150 + Math.min(nav.hop, 4) * 170);
  publish();
}

export const goToId = (id: ViewId) => goTo(VIEW_INDEX[id]);

export function step(dir: 1 | -1) {
  const here = nav.anim ? nav.to : nav.t >= 0.5 ? nav.to : nav.from;
  goTo(here + dir);
}

/** Advance the timed part of navigation. Called once per animation frame. */
export function tick(now: number) {
  const a = nav.anim;
  if (!a) return;
  const k = clamp((now - a.start) / a.dur, 0, 1);
  nav.t = a.t0 + (a.t1 - a.t0) * easeInOut(k);
  if (k >= 1) {
    if (a.t1 === 1) commit();
    else {
      nav.to = nav.from;
      nav.t = 0;
      nav.anim = null;
      publish();
    }
    return;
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

let release: ReturnType<typeof setTimeout> | undefined;

function onWheel(e: WheelEvent) {
  if (useApp.getState().palette) return;
  let dy = e.deltaY;
  if (e.deltaMode === 1) dy *= 16;
  if (e.deltaMode === 2) dy *= innerHeight;
  if (Math.abs(e.deltaX) > Math.abs(dy)) return; // horizontal: leave it to rails
  if (scrollsNatively(e.target, dy)) return;
  e.preventDefault();

  const now = performance.now();
  const gap = now - nav.lastWheel;
  nav.lastWheel = now;
  if (nav.locked) {
    if (gap > 220) nav.locked = false;
    else return;
  }
  if (nav.anim && nav.anim.t1 === 1) return; // mid-flight: let it land

  // A single large delta is a mouse-wheel notch: one notch, one room.
  if (Math.abs(dy) >= 60) {
    step(dy > 0 ? 1 : -1);
    nav.locked = true;
    return;
  }

  // Otherwise it's a trackpad: scrub the flight with the fingers.
  nav.anim = null;
  if (nav.t === 0) {
    const next = nav.from + Math.sign(dy);
    if (next < 0 || next > LAST || dy === 0) return;
    nav.to = next;
    nav.hop = 1;
  }
  const dir = Math.sign(nav.to - nav.from) || 1;
  nav.t += (dy * dir) / 650;
  if (nav.t <= 0) {
    nav.t = 0;
    nav.to = nav.from;
  }
  if (nav.t >= 1) {
    commit();
    nav.locked = true;
    clearTimeout(release);
    return;
  }
  publish();

  clearTimeout(release);
  release = setTimeout(() => {
    if (nav.anim || nav.t === 0) return;
    if (nav.t > 0.14) animateTo(1, 300 + (1 - nav.t) * 700);
    else animateTo(0, 280);
    nav.locked = true;
  }, 110);
}

let touch: { y: number; x: number; skip: boolean } | null = null;

function onTouchStart(e: TouchEvent) {
  const t = e.touches[0];
  let el = e.target as HTMLElement | null;
  let skip = false;
  while (el && el !== document.body) {
    if (el.dataset?.scroll !== undefined && el.scrollHeight > el.clientHeight + 1)
      skip = true;
    if (el.dataset?.rail !== undefined) skip = true;
    el = el.parentElement;
  }
  touch = { x: t.clientX, y: t.clientY, skip };
}

function onTouchEnd(e: TouchEvent) {
  if (!touch || touch.skip || useApp.getState().palette) return;
  const t = e.changedTouches[0];
  const dy = touch.y - t.clientY;
  const dx = touch.x - t.clientX;
  touch = null;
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
  const el = e.target as HTMLElement;
  if (el.closest("input, textarea, [contenteditable]")) return;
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
  const start = fromHash();
  nav.from = nav.to = start;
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
  if (i === from) return 1 - s(t / 0.42);
  if (i === to) return s((t - 0.58) / 0.42);
  return 0;
}
