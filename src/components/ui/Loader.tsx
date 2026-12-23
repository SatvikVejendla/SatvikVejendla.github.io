"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { EXPERIENCE, PROJECTS, SKILL_CLUSTERS } from "@/lib/data";
import { useApp } from "@/lib/store";

const SKILLS = SKILL_CLUSTERS.reduce((n, c) => n + c.skills.length, 0);

/** Each line, and what it reports. `ok` ones run a row of dots out to it. */
const LINES: { at: string; text: string; then?: string; ok?: true }[] = [
  { at: "0.000", text: "initializing device 0", then: "SV-PG26" },
  { at: "0.014", text: "driver 580.42 · cuda 13.0 · nvcc 13.0" },
  { at: "0.031", text: "mapping die floorplan", ok: true },
  { at: "0.058", text: `${PROJECTS.length} memory channels up`, then: `${PROJECTS.length} projects loaded` },
  { at: "0.092", text: `${EXPERIENCE.length} power phases online`, then: `${EXPERIENCE.length} roles armed` },
  { at: "0.118", text: `${SKILL_CLUSTERS.length} compute clusters up`, then: `${SKILLS} skills resident` },
  { at: "0.181", text: "link training pcie gen5 x16", ok: true },
];
const STEP = 60;

/**
 * A short boot log while the scene compiles shaders and draws its textures.
 * It never gates on a click: as soon as the first frames are on screen (and a
 * minimum beat has passed) it says READY, lifts, and the camera flies in.
 *
 * The lines run on CSS alone, so they start with the HTML, before any script,
 * and don't stutter while the page is busy.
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
    const wait = Math.max(0, 400 - (performance.now() - start.current));
    // Just long enough for READY to register.
    const t = setTimeout(() => useApp.getState().set({ booted: true }), wait + 120);
    return () => clearTimeout(t);
  }, [ready, booted]);

  return (
    <AnimatePresence>
      {!booted && (
        <motion.div
          className="fixed inset-0 z-[70] grid place-items-center bg-bg px-6"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.65, 0, 0.35, 1] }}
        >
          {/* Gone ahead of the backdrop, so it never overlaps the page. */}
          <motion.div
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="w-full max-w-[clamp(340px,54vw,1100px)] font-mono text-[clamp(15px,min(1.6vw,2.7vh),32px)] leading-none max-sm:text-[3.15vw]"
          >
            <div className="flex items-baseline justify-between">
              <span className="text-ink">
                <span className="mr-[0.7em] text-ember">$</span>./satvik-vejendla
              </span>
              <span className="text-ink-2 tabular-nums">{Math.round(pct)}%</span>
            </div>
            <div className="mt-[1.1em] h-[2px] bg-white/10">
              <div className="h-full bg-ember shadow-[0_0_14px_rgb(255_90_31/0.7)]" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-[1.7em] space-y-[0.95em]">
              {LINES.map(({ at, text, then, ok }, i) => (
                <div key={at} className="boot-line flex items-baseline whitespace-nowrap" style={{ animationDelay: `${60 + i * STEP}ms` }}>
                  <span className="mr-[0.9em] hidden text-ink-3 tabular-nums sm:inline">[{at}]</span>
                  <span className="text-ink-2">{text}</span>
                  {then && (
                    <span className="text-ink">
                      <span className="text-ink-3">&nbsp;·&nbsp;</span>
                      {then}
                    </span>
                  )}
                  {ok && (
                    <>
                      <span className="boot-dots mx-[0.7em] h-[2px] flex-1 self-center" style={{ animationDelay: `${100 + i * STEP}ms` }} />
                      <span className="boot-line text-ink" style={{ animationDelay: `${240 + i * STEP}ms` }}>
                        ok
                      </span>
                    </>
                  )}
                </div>
              ))}
              <div className="boot-line flex h-[1em] items-center" style={{ animationDelay: `${60 + LINES.length * STEP}ms` }}>
                {ready ? (
                  <span className="font-semibold tracking-[0.08em] text-ember [text-shadow:0_0_18px_rgb(255_90_31/0.6)]">READY</span>
                ) : (
                  <span className="boot-cursor h-[1em] w-[0.55em] bg-ember" />
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
