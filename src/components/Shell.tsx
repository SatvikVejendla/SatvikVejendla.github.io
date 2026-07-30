"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { STOP_HEIGHT, track } from "@/lib/journey";
import { REGIONS } from "@/lib/regions";
import { useApp } from "@/lib/store";
import { Boot } from "./hud/Boot";
import { DeviceFault } from "./hud/DeviceFault";
import { Hud } from "./hud/Hud";
import { Panels } from "./panels/Panels";
import { useJourney } from "./useJourney";

const Scene = dynamic(() => import("./scene/Scene"), { ssr: false });

/** Track height before any collapse — read at import, so it is the full one. */
const DEFAULT_TRACK = track.length * STOP_HEIGHT * 100;

export function Shell() {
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
      {/* The track can be shorter on a phone, where the memory array is read
          from one pose instead of a row at a time. `useJourney` keeps the
          variable current; this literal is the landscape figure, and serves as
          the server-rendered fallback so hydration matches. */}
      <div
        aria-hidden
        style={{ height: `var(--track-h, ${DEFAULT_TRACK}svh)` }}
      />

      {/* The canvas sits above the spacer in the stacking order so clicks on
          the die actually reach it; the spacer only exists to create height. */}
      <div className="fixed inset-0 z-0 bg-void">
        <Scene />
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
