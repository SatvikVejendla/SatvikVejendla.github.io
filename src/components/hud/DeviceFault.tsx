"use client";

import { useEffect, useState } from "react";

/**
 * A GPU-themed portfolio that loses its GPU context should say so rather than
 * silently freeze. Browsers drop WebGL contexts on memory pressure, sleep, or
 * driver resets — this catches that and offers a reset.
 */
export function DeviceFault() {
  const [lost, setLost] = useState(false);

  useEffect(() => {
    const canvas = document.querySelector("canvas");
    if (!canvas) return;
    const onLost = () => setLost(true);
    const onRestored = () => setLost(false);
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    return () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
    };
  }, []);

  if (!lost) return null;

  return (
    <div className="absolute inset-0 z-[60] flex items-center justify-center bg-void/95 px-6">
      <div className="hud-panel bracket max-w-md p-6 text-center">
        <div className="hud-label mb-3 text-orange">◆ DEVICE FAULT</div>
        <p className="text-[13px] leading-relaxed text-dim">
          The GPU context was lost. This usually means the browser reclaimed
          memory or the display driver reset.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 cursor-pointer border border-orange/50 px-5 py-2 transition-colors hover:bg-orange/10"
        >
          <span className="hud-label text-orange">RESET DEVICE</span>
        </button>
      </div>
    </div>
  );
}
