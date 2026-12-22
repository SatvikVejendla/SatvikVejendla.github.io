"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cam } from "@/lib/anchors";
import { CONTACT } from "@/lib/data";
import { goTo } from "@/lib/nav";
import { useApp } from "@/lib/store";
import { VIEWS } from "@/lib/views";
import { Github, Linkedin, Search } from "./icons";
import { pad, useNarrow } from "./views/shared";

function Telemetry() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    let last = "";
    const loop = () => {
      const s = `X ${cam.tx.toFixed(1).padStart(5, " ")}  Z ${cam.tz.toFixed(1).padStart(5, " ")}  R ${cam.dist.toFixed(0)}`;
      if (s !== last && ref.current) ref.current.textContent = last = s;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <span ref={ref} className="whitespace-pre tabular-nums" />;
}

const ease = [0.16, 1, 0.3, 1] as const;
const glide = { type: "spring", stiffness: 420, damping: 38, mass: 0.9 } as const;

/**
 * One cell per room. A single lit block springs from room to room, a softer
 * one follows the pointer, and on a phone only the open room shows its name,
 * the label opening and closing as you move.
 */
function Dock({ view }: { view: number }) {
  const [hover, setHover] = useState<number | null>(null);
  // Where the hover highlight last sat, so it can fade out in place.
  const [spot, setSpot] = useState({ x: 0, w: 0, snap: true });
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const narrow = useNarrow();
  const lit = hover !== null && hover !== view;
  const enter = (i: number) => {
    const el = cells.current[i];
    // From nothing lit, appear in place; from another cell, slide over.
    if (el) setSpot({ x: el.offsetLeft, w: el.offsetWidth, snap: !lit });
    setHover(i);
  };
  return (
    <div
      onMouseLeave={() => setHover(null)}
      className="pointer-events-auto relative flex items-center border border-white/10 bg-[#0a0a0c]/75 p-1 shadow-[0_18px_50px_-18px_rgb(0_0_0/0.9)] backdrop-blur-xl"
    >
      {/* One hover highlight for the whole dock: it slides between cells and
          only fades when the pointer leaves, so nothing lingers behind. */}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute top-1 bottom-1 left-0 bg-white/[0.04]"
        initial={false}
        animate={{ x: spot.x, width: spot.w, opacity: lit ? 1 : 0 }}
        transition={{
          x: spot.snap ? { duration: 0 } : glide,
          width: spot.snap ? { duration: 0 } : glide,
          opacity: { duration: lit ? 0.12 : 0.2 },
        }}
      />
      {VIEWS.map((v, i) => {
        const on = i === view;
        const showLabel = on || !narrow;
        return (
          <button
            key={v.id}
            onClick={() => goTo(i)}
            ref={(el) => void (cells.current[i] = el)}
            onMouseEnter={() => enter(i)}
            aria-current={on ? "page" : undefined}
            aria-label={v.label}
            className={`relative flex h-9 items-center px-3 text-[12px] transition-colors duration-300 md:px-3.5 ${on ? "text-ink" : "text-ink-3 hover:text-ink-2"}`}
          >
            {on && (
              <motion.span layoutId="dock-on" className="absolute inset-0 border border-white/10 bg-white/[0.075]" transition={glide}>
                <span className="absolute inset-x-2.5 bottom-0 h-[2px] bg-ember shadow-[0_0_12px_rgb(255_90_31/0.85)]" />
              </motion.span>
            )}
            <span className={`relative font-mono text-[10px] tabular-nums transition-colors duration-300 ${on ? "text-ember" : ""}`}>
              {pad(i + 1)}
            </span>
            <AnimatePresence initial={false}>
              {showLabel && (
                <motion.span
                  key="label"
                  className="relative overflow-hidden font-medium whitespace-nowrap"
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: "auto", opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.32, ease }}
                >
                  <span className="pl-2">{v.label}</span>
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        );
      })}
    </div>
  );
}

export function Chrome() {
  const view = useApp((s) => s.view);
  const set = useApp((s) => s.set);
  const gh = CONTACT.find((c) => c.label === "GITHUB")!;
  const li = CONTACT.find((c) => c.label === "LINKEDIN")!;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 select-none">
      {/* ---- Top bar ---- */}
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1, ease }}
        className="absolute inset-x-0 top-0 flex items-start justify-between px-5 pt-5 md:px-8 md:pt-6"
      >
        <button onClick={() => goTo(0)} className="pointer-events-auto group text-left" aria-label="Back to the start">
          <span className="label flex items-center gap-2.5 transition-colors group-hover:!text-ink-2">
            <span className="inline-block size-1.5 bg-ember" />
            SV-PG26 / {VIEWS[view].ref} <span className="text-ink">{VIEWS[view].part}</span>
          </span>
        </button>

        <div className="flex items-center gap-2">
          <a
            href={gh.href}
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
            className="pointer-events-auto hidden size-11 place-items-center border border-white/12 bg-[#060607]/60 text-ink-2 transition-colors hover:border-white/40 hover:text-ink md:grid"
          >
            <Github className="size-[18px]" />
          </a>
          <a
            href={li.href}
            target="_blank"
            rel="noreferrer"
            aria-label="LinkedIn"
            className="pointer-events-auto hidden size-11 place-items-center border border-white/12 bg-[#060607]/60 text-ink-2 transition-colors hover:border-white/40 hover:text-ink md:grid"
          >
            <Linkedin className="size-[17px]" />
          </a>
          <button
            onClick={() => set({ palette: true })}
            className="pointer-events-auto flex h-11 items-center gap-3 border border-white/12 bg-[#060607]/60 pr-2 pl-4 font-mono text-[12.5px] tracking-wide text-ink-2 uppercase transition-colors hover:border-white/40 hover:text-ink"
          >
            <Search className="size-4" />
            <span className="hidden sm:inline">Jump to</span>
            <kbd className="border border-white/12 px-2 py-1 text-[11px] text-ink-3">⌘K</kbd>
          </button>
        </div>
      </motion.header>

      {/* On a phone, sheet content scrolls under the dock: fade it out. */}
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-bg via-bg/85 to-transparent md:hidden" />

      {/* ---- Dock: a segmented strip, one cell per room ---- */}
      <motion.nav
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2, ease }}
        className="absolute inset-x-0 bottom-0 flex justify-center px-3 pb-[max(14px,env(safe-area-inset-bottom))] md:pb-6"
        aria-label="Sections"
      >
        <Dock view={view} />
      </motion.nav>

      {/* ---- Corners (desktop) ---- */}
      <div className="label absolute bottom-8 left-8 hidden items-center gap-3 min-[1160px]:flex">
        <span className="text-ink-2">Cam</span>
        <Telemetry />
      </div>

    </div>
  );
}
