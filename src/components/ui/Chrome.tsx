"use client";

import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { cam } from "@/lib/anchors";
import { CONTACT, EXPERIENCE } from "@/lib/data";
import { goTo, step } from "@/lib/nav";
import { useApp } from "@/lib/store";
import { VIEWS } from "@/lib/views";
import { ChevronDown, ChevronUp, Github, Linkedin, Search } from "./icons";
import { pad } from "./views/shared";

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

export function Chrome() {
  const view = useApp((s) => s.view);
  const set = useApp((s) => s.set);
  const now = EXPERIENCE.find((j) => j.active);
  const gh = CONTACT.find((c) => c.label === "GITHUB")!;
  const li = CONTACT.find((c) => c.label === "LINKEDIN")!;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 select-none">
      {/* ---- Top bar ---- */}
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2, ease }}
        className="absolute inset-x-0 top-0 flex items-start justify-between px-5 pt-5 md:px-8 md:pt-6"
      >
        <button onClick={() => goTo(0)} className="pointer-events-auto group text-left" aria-label="Back to the start">
          <span className="wide block text-[13px] font-extrabold tracking-wide uppercase transition-colors group-hover:text-ember-2">
            Satvik Vejendla
          </span>
          <span className="label mt-1 block !text-[9.5px]">
            SV-PG26 / {VIEWS[view].ref} <span className="text-ink-2">{VIEWS[view].part}</span>
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          {now && (
            <span className="mr-2 hidden items-center gap-2.5 font-mono text-[11px] text-ink-2 lg:flex">
              <span className="led" />
              NOW · {now.role.replace("Software Development Engineer", "SDE")} @ <span className="text-ink">{now.short}</span>
            </span>
          )}
          <a
            href={gh.href}
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
            className="pointer-events-auto hidden size-9 place-items-center border border-white/12 bg-[#060607]/60 text-ink-2 transition-colors hover:border-white/40 hover:text-ink md:grid"
          >
            <Github className="size-4" />
          </a>
          <a
            href={li.href}
            target="_blank"
            rel="noreferrer"
            aria-label="LinkedIn"
            className="pointer-events-auto hidden size-9 place-items-center border border-white/12 bg-[#060607]/60 text-ink-2 transition-colors hover:border-white/40 hover:text-ink md:grid"
          >
            <Linkedin className="size-3.5" />
          </a>
          <button
            onClick={() => set({ palette: true })}
            className="pointer-events-auto flex h-9 items-center gap-2.5 border border-white/12 bg-[#060607]/60 pr-1.5 pl-3 font-mono text-[11px] tracking-wide text-ink-2 uppercase transition-colors hover:border-white/40 hover:text-ink"
          >
            <Search className="size-3.5" />
            <span className="hidden sm:inline">Jump to</span>
            <kbd className="border border-white/12 px-1.5 py-0.5 text-[10px] text-ink-3">⌘K</kbd>
          </button>
        </div>
      </motion.header>

      {/* On a phone, sheet content scrolls under the dock: fade it out. */}
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-bg via-bg/85 to-transparent md:hidden" />

      {/* ---- Dock: a segmented strip, one cell per room ---- */}
      <motion.nav
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.35, ease }}
        className="absolute inset-x-0 bottom-0 flex justify-center px-3 pb-[max(14px,env(safe-area-inset-bottom))] md:pb-6"
        aria-label="Sections"
      >
        <div className="pointer-events-auto flex border border-white/12 bg-[#08080a]/85 backdrop-blur-md">
          {VIEWS.map((v, i) => {
            const on = i === view;
            return (
              <button
                key={v.id}
                onClick={() => goTo(i)}
                aria-current={on ? "page" : undefined}
                className={`relative flex h-10 items-center gap-2 border-l border-white/[0.07] px-3 text-[12px] transition-colors first:border-l-0 md:px-3.5 ${on ? "bg-white/[0.06] text-ink" : "text-ink-3 hover:bg-white/[0.03] hover:text-ink-2"}`}
              >
                {on && <motion.span layoutId="dock-bar" className="absolute inset-x-0 top-0 h-[2px] bg-ember" transition={{ duration: 0.35, ease }} />}
                <span className={`font-mono text-[10px] tabular-nums ${on ? "text-ember" : ""}`}>{pad(i + 1)}</span>
                <span className={`${on ? "inline" : "hidden md:inline"} font-medium`}>{v.label}</span>
              </button>
            );
          })}
        </div>
      </motion.nav>

      {/* ---- Corners (desktop) ---- */}
      <div className="label absolute bottom-7 left-8 hidden flex-col gap-1.5 lg:flex">
        <span className="flex items-center gap-2 text-ink-2">
          <span className="inline-block size-1.5 bg-ember" /> {VIEWS[view].part}
        </span>
        <Telemetry />
      </div>

      <div className="absolute right-8 bottom-6 hidden items-center gap-3 lg:flex">
        <span className="label tabular-nums">
          <span className="text-ink">{pad(view + 1)}</span> / {pad(VIEWS.length)}
        </span>
        <div className="pointer-events-auto flex flex-col border border-white/12 bg-[#060607]/60">
          <button
            onClick={() => step(-1)}
            disabled={view === 0}
            aria-label="Previous section"
            className="grid size-8 place-items-center text-ink-2 transition-colors hover:text-ink disabled:opacity-30"
          >
            <ChevronUp className="size-4" />
          </button>
          <button
            onClick={() => step(1)}
            disabled={view === VIEWS.length - 1}
            aria-label="Next section"
            className="grid size-8 place-items-center border-t border-white/12 text-ink-2 transition-colors hover:text-ink disabled:opacity-30"
          >
            <ChevronDown className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
