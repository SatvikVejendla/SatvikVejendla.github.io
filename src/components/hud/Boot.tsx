"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { IDENTITY } from "@/lib/data";
import { useApp } from "@/lib/store";

const LINES: [string, string][] = [
  ["0.000", "initializing device context"],
  ["0.014", "driver 580.42 · cuda 13.0 · nvcc release 13.0"],
  ["0.031", `device 0: ${IDENTITY.device}  [ arch sm_120 ]`],
  ["0.058", "mapping die floorplan ................ ok"],
  ["0.092", "6 SM clusters online · 96 cores resident"],
  ["0.118", "12 HBM banks attached · 704 GB/s"],
  ["0.147", "7 kernels in flight · scheduler armed"],
  ["0.181", "link training pcie gen5 x16 .......... ok"],
  ["0.219", "READY"],
];

/*
 * The lines rattle off at POST speed — 90 + 8 x 55 = 530ms for the lot —
 * and then the readout sits on READY for the rest of its 1300ms budget
 * before the die takes over. Reading the last line is the point; watching
 * the ones above it arrive is not.
 */
const FIRST_LINE_MS = 90;
const LINE_MS = 55;
const HANDOFF_MS = 770;

/**
 * A short POST readout that dissolves on its own. No gate, no button — as
 * soon as the lines have run and the canvas has painted, the die takes over.
 */
export function Boot() {
  const booted = useApp((s) => s.booted);
  const ready = useApp((s) => s.ready);
  const [shown, setShown] = useState(0);
  const [timedOut, setTimedOut] = useState(false);

  const done = shown >= LINES.length;

  useEffect(() => {
    if (booted || done) return;
    const t = setTimeout(
      () => setShown((s) => s + 1),
      shown === 0 ? FIRST_LINE_MS : LINE_MS,
    );
    return () => clearTimeout(t);
  }, [shown, booted, done]);

  // If the canvas never reports in — no WebGL, blocked context — let people
  // through anyway rather than holding them on a loading screen.
  useEffect(() => {
    if (!done || ready) return;
    const t = setTimeout(() => setTimedOut(true), 4000);
    return () => clearTimeout(t);
  }, [done, ready]);

  useEffect(() => {
    if (booted || !done || !(ready || timedOut)) return;
    const t = setTimeout(() => useApp.getState().boot(), HANDOFF_MS);
    return () => clearTimeout(t);
  }, [booted, done, ready, timedOut]);

  const progress = (shown / LINES.length) * 100;

  return (
    <AnimatePresence>
      {!booted && (
        <motion.div
          key="boot"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, filter: "blur(14px)" }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="scanlines fixed inset-0 z-50 flex items-center justify-center bg-void px-6"
        >
          <div className="w-full max-w-[min(62rem,92vw)]">
            <div className="mb-5 flex items-baseline justify-between border-b border-cyan/20 pb-2.5 sm:mb-7 sm:pb-3">
              <span className="hud-label text-[0.62rem] text-cyan sm:text-[0.95rem]">
                $ nvidia-smi --query
              </span>
              <span className="hud-label tabular text-[0.62rem] text-faint sm:text-[0.95rem]">
                POST {progress.toFixed(0)}%
              </span>
            </div>

            <div className="mb-5 font-mono text-[11.5px] leading-[1.75] sm:mb-7 sm:text-[17px] sm:leading-[1.7]">
              {LINES.slice(0, shown).map(([ts, text], i) => {
                const last = i === LINES.length - 1;
                return (
                  <motion.div
                    key={ts}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.16 }}
                    className="flex gap-2.5 sm:gap-4"
                  >
                    <span className="shrink-0 tabular text-faint">[{ts}]</span>
                    <span className={last ? "text-cyan" : "text-dim"}>
                      {text}
                    </span>
                  </motion.div>
                );
              })}
              {!done && (
                <span className="anim-blink inline-block h-3 w-2 bg-cyan align-middle sm:h-4 sm:w-2.5" />
              )}
            </div>

            <div className="relative mt-1 h-[2px] w-full overflow-hidden bg-cyan/15">
              <motion.div
                className="absolute inset-y-0 left-0 bg-cyan"
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.18 }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
