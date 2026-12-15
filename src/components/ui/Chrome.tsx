"use client";

import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { cam } from "@/lib/anchors";
import { CONTACT } from "@/lib/data";
import { goTo } from "@/lib/nav";
import { useApp } from "@/lib/store";
import { VIEWS } from "@/lib/views";
import { Github, Linkedin, Search } from "./icons";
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
      <div className="label absolute bottom-8 left-8 hidden items-center gap-3 lg:flex">
        <span className="text-ink-2">Cam</span>
        <Telemetry />
      </div>

    </div>
  );
}
