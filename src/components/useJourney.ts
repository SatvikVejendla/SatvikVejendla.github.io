"use client";

import { useEffect } from "react";
import { clamp } from "@/lib/anim";
import {
  INSTANT_WITHIN,
  LAST_STOP,
  STOPS,
  STOP_HEIGHT,
  STOP_POS,
  progressFromUnit,
  scroll,
  setFlatMemory,
  stopFor,
  track,
} from "@/lib/journey";
import type { RegionId } from "@/lib/regions";
import { useApp } from "@/lib/store";

function scrollMax() {
  return Math.max(
    1,
    document.documentElement.scrollHeight - window.innerHeight,
  );
}

/** Scroll the page so the given stop is centred. */
export function goToStop(index: number, smooth = true) {
  const end = STOP_POS[LAST_STOP];
  const target =
    end <= 0 ? 0 : (STOP_POS[clamp(index, 0, LAST_STOP)] / end) * scrollMax();
  window.scrollTo({ top: target, behavior: smooth ? "smooth" : "auto" });
}

export function goToRegion(region: RegionId, focus = 0) {
  goToStop(stopFor(region, focus));
}

/**
 * Content opacity as a function of distance from the nearest stop, in stop
 * units (so 0.5 is the midpoint between two stops).
 *
 * A plateau, not a ramp. Fading linearly from the stop meant the text only
 * reached full opacity at one exact scroll position, so wherever you happened
 * to stop it usually sat half-faded. Now "arrived" is the normal state across
 * most of the approach and the clear-out happens quickly at the end — and it
 * still reaches zero before the midpoint, so content swaps unseen.
 */
const SETTLE_PLATEAU = 0.32;
const SETTLE_FADE = 0.13;

function settleAt(distance: number) {
  return 1 - clamp((distance - SETTLE_PLATEAU) / SETTLE_FADE, 0, 1);
}

/**
 * Maps native page scroll onto the journey.
 *
 * Progress lives outside React (see `scroll` in journey.ts) because the render
 * loop reads it every frame; only the rounded stop index is pushed into state.
 */
export function useJourney() {
  useEffect(() => {
    // Start at the top even on a refresh — the flight has to begin at the host.
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";

    /**
     * Portrait viewports frame the whole memory array at once, so its rows
     * collapse to a single position and the track gets shorter. The spacer
     * reads the height from a variable rather than from a render, which keeps
     * the server's markup and the client's first paint identical.
     */
    const applyTrack = () => {
      const narrow = window.innerWidth / window.innerHeight <= 1.05;
      const changed = setFlatMemory(narrow);
      document.documentElement.style.setProperty(
        "--track-h",
        `${track.length * STOP_HEIGHT * 100}svh`,
      );
      return changed;
    };

    const update = () => {
      const end = STOP_POS[LAST_STOP];
      const u = (window.scrollY / scrollMax()) * end;
      scroll.progress = progressFromUnit(u);

      const index = Math.round(scroll.progress);

      // Which two stops is this scroll position between? If both belong to a
      // region that swaps outright, hold the content at full opacity and let
      // it change on the spot at the midpoint.
      const i0 = Math.floor(scroll.progress);
      const i1 = Math.min(LAST_STOP, i0 + 1);
      const sameRegion = STOPS[i0].region === STOPS[i1].region;
      const within = sameRegion && INSTANT_WITHIN.includes(STOPS[i0].region);
      scroll.crossing = !sameRegion;

      const settle = within ? 1 : settleAt(Math.abs(scroll.progress - index));
      scroll.settle = settle;
      document.documentElement.style.setProperty("--settle", settle.toFixed(3));
      useApp.getState().setIndex(index);
    };

    const onResize = () => {
      applyTrack();
      update();
    };

    applyTrack();
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", onResize);
    };
  }, []);
}
