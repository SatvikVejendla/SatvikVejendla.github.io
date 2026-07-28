"use client";

import { useEffect } from "react";
import { clamp } from "@/lib/anim";
import {
  LAST_STOP,
  STOP_POS,
  STOPS,
  progressFromUnit,
  scroll,
  stopFor,
} from "@/lib/journey";
import type { RegionId } from "@/lib/regions";
import { useApp } from "@/lib/store";

function scrollMax() {
  return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
}

/** Scroll the page so the given stop is centred. */
export function goToStop(index: number, smooth = true) {
  const end = STOP_POS[LAST_STOP];
  const target =
    end <= 0
      ? 0
      : (STOP_POS[clamp(index, 0, LAST_STOP)] / end) * scrollMax();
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
      const end = STOP_POS[LAST_STOP];
      const u = (window.scrollY / scrollMax()) * end;
      scroll.progress = progressFromUnit(u);

      const index = Math.round(scroll.progress);
      // Soften education's settle curve — its 1.5× weight stretches the
      // approach, so the default sharpness makes the panel feel late.
      const sharpness =
        STOPS[index]?.region === "cache" ? 1.35 : 2.6;
      const settle =
        1 - clamp(Math.abs(scroll.progress - index) * sharpness, 0, 1);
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
