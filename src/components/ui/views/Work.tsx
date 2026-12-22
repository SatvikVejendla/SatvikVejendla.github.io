"use client";

import { AnimatePresence, motion } from "motion/react";
import type { CSSProperties } from "react";
import { EXPERIENCE, type Job } from "@/lib/data";
import { useApp } from "@/lib/store";
import { Chip, Logo, RoomHeader, Sheet, useNarrow, usePin, when } from "./shared";

const Y0 = 2020.5;
const Y1 = 2027.2;

/**
 * When the picked role ran, on a card standing on a lead out of the back of
 * its block. The rest keep theirs to themselves.
 */
function Dates() {
  const job = useApp((s) => s.job);
  const refs = usePin<HTMLDivElement>(
    EXPERIENCE.map((_, i) => `vrm-${i}`),
    (el, p) => {
      // In the plane of its block, so the two read as one piece. It starts at the back edge, clear of the name.
      el.style.transform = `matrix(1, ${p.rise}, ${p.lean}, 1, ${p.x}, ${p.y}) translate(-50%, calc(-100% - 2.6vh))`;
      el.style.visibility = p.on ? "visible" : "hidden";
    },
  );
  return (
    <>
      {EXPERIENCE.map((j, i) => {
        const on = i === job;
        const now = /present/i.test(j.end);
        return (
          <div
            key={j.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            aria-hidden={!on}
            className="pointer-events-none absolute top-0 left-0 flex origin-top-left flex-col items-center"
          >
            {/* The lead grows first, then the card opens upward on the end of it. */}
            <div
              className={`panel origin-bottom !bg-[#09090a]/92 px-[clamp(12px,1.2vw,20px)] py-[clamp(7px,1.25vh,14px)] whitespace-nowrap ${on ? "translate-y-0 opacity-100 transition-[translate,opacity] delay-100 duration-300 ease-out" : "translate-y-3 opacity-0"}`}
              style={{ "--tick": j.color, borderColor: `color-mix(in srgb, ${j.color} 45%, transparent)` } as CSSProperties}
            >
              <p className="wide flex items-center gap-[0.55em] text-[clamp(14px,min(1.4vw,2.35vh),25px)] leading-none font-bold text-ink uppercase">
                {j.start}
                <span className="h-[2px] w-[1em]" style={{ background: j.color }} />
                <span style={now ? { color: j.color } : undefined}>{now ? "Now" : j.end}</span>
              </p>
              <div
                className={`grid ${on ? "grid-rows-[1fr] opacity-100 transition-all delay-200 duration-300 ease-out" : "grid-rows-[0fr] opacity-0"}`}
              >
                <div className="min-h-0 overflow-hidden">
                  <p
                    className="mt-[clamp(5px,0.95vh,11px)] border-t border-white/15 pt-[clamp(3px,0.7vh,8px)] text-[clamp(12.5px,min(1vw,1.65vh),17px)] leading-[1.3] font-medium"
                    style={{ color: `color-mix(in srgb, ${j.color} 68%, white)` }}
                  >
                    {j.role}
                  </p>
                </div>
              </div>
            </div>
            <span
              className={`h-[3.4vh] w-px origin-bottom ${on ? "scale-y-100 transition-transform duration-200 ease-out" : "scale-y-0"}`}
              style={{ background: j.color }}
            />
          </div>
        );
      })}
    </>
  );
}

/** All roles on one time axis, so overlaps and the arc read at a glance. */
function Timeline() {
  const job = useApp((s) => s.job);
  const set = useApp((s) => s.set);
  const ticks = [2021, 2022, 2023, 2024, 2025, 2026, 2027];
  const x = (y: number) => `${((y - Y0) / (Y1 - Y0)) * 100}%`;
  return (
    <div className="pointer-events-auto relative">
      <div className="relative h-[78px]">
        {EXPERIENCE.map((j, i) => {
          const a = when(j.start);
          const b = when(j.end);
          const on = i === job;
          return (
            <button
              key={j.id}
              onPointerEnter={() => set({ job: i, hover: `vrm-${i}` })}
              onPointerLeave={() => set({ hover: null })}
              onClick={() => set({ job: i })}
              aria-label={`${j.org}, ${j.start} to ${j.end}`}
              className="group absolute h-[11px] -translate-y-1/2"
              style={{ left: x(a), width: `calc(${x(b)} - ${x(a)})`, top: `${6 + i * 11}px` }}
            >
              <span
                className={`absolute inset-x-0 top-1/2 h-[5px] -translate-y-1/2 transition-colors duration-300 ${on ? "" : "bg-white/15 group-hover:bg-white/35"}`}
                style={on ? { background: j.color, boxShadow: `0 0 14px ${j.color}cc` } : undefined}
              />
            </button>
          );
        })}
      </div>
      <div className="relative mt-1 h-5 border-t border-white/15">
        {ticks.map((y) => (
          <span key={y} className="label absolute top-2 -translate-x-1/2 !text-[9.5px]" style={{ left: x(y) }}>
            {y}
          </span>
        ))}
      </div>
    </div>
  );
}

function Detail({ j }: { j: Job }) {
  return (
    <motion.article
      key={j.id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="flex items-start gap-4">
        <Logo src={j.logo} alt={j.org} size={44} scale={j.logoScale ?? 1} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="label tabular-nums">
              {j.start} — {j.end}
            </span>
            {j.active && (
              <Chip tone="ember">
                <span className="led !size-[5px]" /> Current
              </Chip>
            )}
          </div>
          <h3 className="wide mt-1.5 text-[clamp(22px,2vw,30px)] leading-tight font-bold tracking-tight uppercase">
            {j.org}
          </h3>
          <p className="mt-1 text-[14.5px] text-ink-2">{j.role}</p>
        </div>
      </div>
      {(j.team || j.note) && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {j.team && <Chip>{j.team}</Chip>}
          {j.note && <Chip tone="quiet">{j.note}</Chip>}
        </div>
      )}
      <ul className="mt-5 space-y-2.5 border-t border-white/10 pt-5">
        {j.bullets.map((b, i) => (
          <li key={i} className="flex gap-3.5 text-[15.5px] leading-relaxed text-ink-2">
            <span className="mt-[10px] size-[6px] shrink-0 bg-ember" />
            {b}
          </li>
        ))}
      </ul>
    </motion.article>
  );
}

export function Work() {
  const narrow = useNarrow();
  const job = useApp((s) => s.job);
  const j = EXPERIENCE[job];

  if (narrow) {
    return (
      <section className="absolute inset-0">
        <RoomHeader n={2} className="absolute top-20 left-5" size="text-[40px]">
          Where I&apos;ve <em>shipped</em>
        </RoomHeader>
        <Sheet>
          <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 pb-4" data-rail>
            {EXPERIENCE.map((x, i) => (
              <button
                key={x.id}
                onClick={() => useApp.getState().set({ job: i })}
                className={`tag shrink-0 ${i === job ? "tag-brand" : ""}`}
                style={{ "--brand": x.color } as CSSProperties}
              >
                {x.short}
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            <Detail j={j} />
          </AnimatePresence>
        </Sheet>
      </section>
    );
  }

  return (
    <section className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(0deg, rgb(6 6 7 / 0.96) 0%, rgb(6 6 7 / 0.82) 30%, rgb(6 6 7 / 0.2) 50%, transparent 60%)",
        }}
      />
      <Dates />

      <div className="absolute right-[5vw] bottom-[6.2rem] left-[5vw] grid grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] items-end gap-[3vw]">
        <div>
          {/* Shrinks with the height too: the logo chips sit right above it. */}
          <RoomHeader n={2} size="text-[clamp(40px,min(4.6vw,13.5vh-46px),76px)]">
            Where I&apos;ve
            <br />
            <em>shipped</em>
          </RoomHeader>
          <p className="rise mt-[clamp(10px,5vh-26px,20px)] max-w-[26rem] text-[14.5px] leading-relaxed text-ink-2">
            Seven roles, seven phases of the power stage, oldest on the left. Point at a phase to read it.
          </p>
          <div className="rise mt-[clamp(12px,7vh-36px,28px)]">
            <Timeline />
          </div>
        </div>
        <div className="panel rise-x pointer-events-auto max-h-[42vh] overflow-y-auto p-7 scroll-thin" data-scroll>
          <AnimatePresence mode="wait">
            <Detail j={j} />
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
