"use client";

import { useEffect } from "react";
import { clamp } from "@/lib/anim";
import { LAST_STOP, scroll, stopFor } from "@/lib/journey";
import type { RegionId } from "@/lib/regions";
import { useApp } from "@/lib/store";

function scrollMax() {
  return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
}

/** Scroll the page so the given stop is centred. */
export function goToStop(index: number, smooth = true) {
  const target = (clamp(index, 0, LAST_STOP) / LAST_STOP) * scrollMax();
  window.scrollTo({ top: target, behavior: smooth ? "smooth" : "auto" });
}

export function goToRegion(region: RegionId, focus = 0) {
  goToStop(stopFor(region, focus));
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

    const update = () => {
      const p = (window.scrollY / scrollMax()) * LAST_STOP;
      scroll.progress = clamp(p, 0, LAST_STOP);

      const index = Math.round(scroll.progress);
      // Content is fully opaque only when parked; it clears out of the way
      // while the camera is in motion between stops.
      const settle = 1 - clamp(Math.abs(scroll.progress - index) * 2.6, 0, 1);
      scroll.settle = settle;
      document.documentElement.style.setProperty("--settle", settle.toFixed(3));
      useApp.getState().setIndex(index);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
}
