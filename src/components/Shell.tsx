"use client";

import dynamic from "next/dynamic";
import { useEffect, useSyncExternalStore } from "react";
import { LAST_STOP, STOP_HEIGHT } from "@/lib/journey";
import { REGIONS } from "@/lib/regions";
import { useApp } from "@/lib/store";
import { Boot } from "./hud/Boot";
import { DeviceFault } from "./hud/DeviceFault";
import { Hud } from "./hud/Hud";
import { Panels } from "./panels/Panels";
import { useJourney } from "./useJourney";

const Scene = dynamic(() => import("./scene/Scene"), { ssr: false });

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeMotion(cb: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function useReducedMotion() {
  return useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
}

export function Shell() {
  const reducedMotion = useReducedMotion();
  const region = useApp((s) => s.region);
  const booted = useApp((s) => s.booted);

  useJourney();

  // Every piece of chrome reads --accent, so one write re-themes the UI.
  useEffect(() => {
    document.documentElement.style.setProperty(
      "--accent",
      REGIONS[region].color,
    );
  }, [region]);

  return (
    <>
      {/* The scroll track. Nothing renders here — its height *is* the journey,
          and every visible layer below is fixed to the viewport. */}
      <div
        aria-hidden
        style={{ height: `${(LAST_STOP + 1) * STOP_HEIGHT * 100}svh` }}
      />

      {/* The canvas sits above the spacer in the stacking order so clicks on
          the die actually reach it; the spacer only exists to create height. */}
      <div className="fixed inset-0 z-0 bg-void">
        <Scene reducedMotion={reducedMotion} />
      </div>

      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-10"
        style={{
          background:
            "radial-gradient(125% 95% at 50% 45%, transparent 38%, rgba(4,6,11,0.55) 100%)",
        }}
      />

      {booted && (
        <>
          <Hud />
          <Panels />
        </>
      )}

      <Boot />
      <DeviceFault />
    </>
  );
}
