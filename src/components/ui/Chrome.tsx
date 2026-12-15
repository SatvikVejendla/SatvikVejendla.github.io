"use client";

import { LayoutGroup, motion } from "motion/react";
import { useEffect, useRef } from "react";
import { cam } from "@/lib/anchors";
import { CONTACT, EXPERIENCE } from "@/lib/data";
import { goTo, step } from "@/lib/nav";
import { useApp } from "@/lib/store";
import { VIEWS } from "@/lib/views";
import { ChevronDown, ChevronUp, Chip, Github, Linkedin, Search } from "./icons";

const pad = (n: number) => String(n).padStart(2, "0");

function Telemetry() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    let last = "";
    const loop = () => {
      const s = `AZ ${cam.az.toFixed(1).padStart(5, "0")}°  EL ${cam.el.toFixed(1).padStart(4, "0")}°  R ${cam.dist.toFixed(1)}`;
      if (s !== last && ref.current) ref.current.textContent = last = s;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <span ref={ref} className="tabular-nums" />;
}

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
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-x-0 top-0 flex items-center justify-between px-5 pt-5 md:px-8 md:pt-7"
      >
        <button
          onClick={() => goTo(0)}
          className="pointer-events-auto group flex items-center gap-3"
          aria-label="Back to the start"
        >
          <span className="grid size-9 place-items-center rounded-xl border border-line bg-white/[0.03] text-ink transition-colors group-hover:border-ember/60 group-hover:text-ember-2">
            <Chip className="size-5" />
          </span>
          <span className="hidden text-left leading-tight sm:block">
            <span className="block text-[13.5px] font-medium tracking-tight">Satvik Vejendla</span>
            <span className="label block !text-[9.5px]">
              {pad(view + 1)} · {VIEWS[view].part}
            </span>
          </span>
        </button>

        <div className="flex items-center gap-2">
          {now && (
            <span className="glass-soft hidden items-center gap-2.5 rounded-full py-1.5 pr-3.5 pl-3 text-[12.5px] text-ink-2 lg:flex">
              <span className="live-dot" />
              Now: {now.role.replace("Software Development Engineer", "SDE")} at{" "}
              <span className="text-ink">{now.short}</span>
            </span>
          )}
          <a
            href={gh.href}
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
            className="pointer-events-auto glass-soft hidden size-9 place-items-center rounded-full text-ink-2 transition-colors hover:text-ink md:grid"
          >
            <Github className="size-4" />
          </a>
          <a
            href={li.href}
            target="_blank"
            rel="noreferrer"
            aria-label="LinkedIn"
            className="pointer-events-auto glass-soft hidden size-9 place-items-center rounded-full text-ink-2 transition-colors hover:text-ink md:grid"
          >
            <Linkedin className="size-3.5" />
          </a>
          <button
            onClick={() => set({ palette: true })}
            className="pointer-events-auto glass-soft flex h-9 items-center gap-2.5 rounded-full pr-2 pl-3.5 text-[12.5px] text-ink-2 transition-colors hover:text-ink"
          >
            <Search className="size-3.5" />
            <span className="hidden sm:inline">Jump to anything</span>
            <kbd className="rounded-md border border-line bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-ink-2">
              ⌘K
            </kbd>
          </button>
        </div>
      </motion.header>

      {/* On a phone, sheet content scrolls under the dock: fade it out. */}
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-bg via-bg/85 to-transparent md:hidden" />

      {/* ---- Dock ---- */}
      <motion.nav
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-x-0 bottom-0 flex justify-center px-3 pb-[max(14px,env(safe-area-inset-bottom))] md:pb-6"
        aria-label="Sections"
      >
        <LayoutGroup>
          <div className="glass pointer-events-auto flex items-center gap-0.5 rounded-full p-1">
            {VIEWS.map((v, i) => {
              const on = i === view;
              return (
                <button
                  key={v.id}
                  onClick={() => goTo(i)}
                  aria-current={on ? "page" : undefined}
                  className={`relative flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] transition-colors md:px-3.5 ${on ? "text-ink" : "text-ink-3 hover:text-ink-2"}`}
                >
                  {on && (
                    <motion.span
                      layoutId="dock-pill"
                      className="absolute inset-0 rounded-full bg-white/[0.07] ring-1 ring-white/10"
                      transition={{ type: "spring", stiffness: 420, damping: 36 }}
                    />
                  )}
                  <span
                    className={`relative font-mono text-[10px] tabular-nums ${on ? "text-ember" : ""}`}
                  >
                    {pad(i + 1)}
                  </span>
                  <span className={`relative ${on ? "inline" : "hidden md:inline"}`}>{v.label}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      </motion.nav>

      {/* ---- Corners (desktop) ---- */}
      <div className="label absolute bottom-8 left-8 hidden flex-col gap-1.5 lg:flex">
        <span className="flex items-center gap-2 text-ink-2">
          <span className="inline-block size-1.5 rounded-full bg-ember" /> {VIEWS[view].part}
        </span>
        <Telemetry />
      </div>

      <div className="absolute right-8 bottom-7 hidden items-center gap-3 lg:flex">
        <span className="label tabular-nums">
          <span className="text-ink">{pad(view + 1)}</span> / {pad(VIEWS.length)}
        </span>
        <div className="glass-soft pointer-events-auto flex flex-col overflow-hidden rounded-full">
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
            className="grid size-8 place-items-center text-ink-2 transition-colors hover:text-ink disabled:opacity-30"
          >
            <ChevronDown className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
