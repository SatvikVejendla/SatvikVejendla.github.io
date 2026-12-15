"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useApp } from "@/lib/store";

/**
 * A short fabrication readout while the scene compiles shaders and draws its
 * textures. It never gates on a click: as soon as the first frames are on
 * screen (and a minimum beat has passed) it lifts and the camera flies in.
 */
export function Loader() {
  const ready = useApp((s) => s.ready);
  const booted = useApp((s) => s.booted);
  const [pct, setPct] = useState(0);
  const start = useRef(0);

  useEffect(() => {
    start.current = performance.now();
    let raf = 0;
    const loop = () => {
      const t = (performance.now() - start.current) / 1000;
      const { ready } = useApp.getState();
      // Ease towards 88% on its own; only the scene being ready finishes it.
      setPct((p) => {
        const cap = ready ? 100 : 88;
        const target = Math.min(cap, ready ? 100 : 88 * (1 - Math.exp(-t * 1.6)));
        return p + (target - p) * (ready ? 0.22 : 0.12);
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!ready || booted) return;
    const wait = Math.max(0, 600 - (performance.now() - start.current));
    const t = setTimeout(() => useApp.getState().set({ booted: true }), wait + 120);
    return () => clearTimeout(t);
  }, [ready, booted]);

  return (
    <AnimatePresence>
      {!booted && (
        <motion.div
          className="fixed inset-0 z-[70] flex flex-col justify-between bg-bg p-6 md:p-10"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.55, ease: [0.65, 0, 0.35, 1] }}
        >
          <div className="label flex justify-between whitespace-nowrap">
            <span>SV-PG26 · Rev 3.0</span>
            <span className="hidden sm:inline">Satvik Vejendla — Portfolio</span>
          </div>

          <div className="flex flex-col items-center">
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="display text-center text-[clamp(34px,5.2vw,76px)]"
            >
              Bringing up <em>the board</em>
            </motion.p>
          </div>

          <div>
            <div className="label mb-3 flex justify-between tabular-nums">
              <span>
                {pct < 30
                  ? "Laying out the board"
                  : pct < 60
                    ? "Etching copper"
                    : pct < 90
                      ? "Placing parts"
                      : "Power on"}
              </span>
              <span className="text-ink">{Math.round(pct)}%</span>
            </div>
            <div className="h-px w-full bg-white/10">
              <div
                className="h-[2px] bg-ember shadow-[0_0_12px_rgb(255_90_31/0.9)]"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
