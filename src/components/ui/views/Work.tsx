"use client";

import { AnimatePresence, motion } from "motion/react";
import { EXPERIENCE, type Job } from "@/lib/data";
import { useApp } from "@/lib/store";
import { Chip, Logo, RoomHeader, Sheet, useNarrow, when } from "./shared";

const Y0 = 2020.5;
const Y1 = 2027.2;

/** All roles on one time axis, so overlaps (and the arc) read at a glance. */
function Timeline() {
  const job = useApp((s) => s.job);
  const set = useApp((s) => s.set);
  const years = [2021, 2022, 2023, 2024, 2025, 2026, 2027];
  const x = (y: number) => `${((y - Y0) / (Y1 - Y0)) * 100}%`;

  return (
    <div className="rise pointer-events-auto relative">
      <div className="relative h-[86px]">
        {EXPERIENCE.map((j, i) => {
          const a = when(j.start);
          const b = when(j.end);
          const on = i === job;
          return (
            <button
              key={j.id}
              onPointerEnter={() => set({ job: i })}
              onClick={() => set({ job: i })}
              aria-label={`${j.org}, ${j.start} to ${j.end}`}
              className="group absolute h-[12px] -translate-y-1/2"
              style={{ left: x(a), width: `calc(${x(b)} - ${x(a)})`, top: `${6 + i * 12}px` }}
            >
              <span
                className={`absolute inset-x-0 top-1/2 h-[5px] -translate-y-1/2 rounded-full transition-all duration-300 ${on ? "bg-ember shadow-[0_0_18px_rgb(255_90_31/0.8)]" : "bg-white/15 group-hover:bg-white/30"}`}
              />
              {j.active && (
                <span className="absolute top-1/2 right-0 size-2 translate-x-1/2 -translate-y-1/2 rounded-full bg-ember live-dot" />
              )}
            </button>
          );
        })}
      </div>
      <div className="relative mt-2 h-5 border-t border-white/10">
        {years.map((y) => (
          <span
            key={y}
            className="label absolute top-2 -translate-x-1/2 !text-[9.5px]"
            style={{ left: x(y) }}
          >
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
      initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, y: -10, filter: "blur(6px)" }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="flex items-start justify-between gap-4">
        <Logo src={j.logo} alt={j.org} size={52} scale={j.logoScale ?? 1} />
        <div className="flex flex-col items-end gap-1.5">
          {j.active ? (
            <Chip tone="ember">
              <span className="live-dot !size-[5px]" /> Current
            </Chip>
          ) : null}
          <span className="label tabular-nums">
            {j.start} — {j.end}
          </span>
        </div>
      </div>
      <h3 className="display mt-6 text-[clamp(34px,3.2vw,52px)]">{j.org}</h3>
      <p className="mt-2 text-[15px] text-ink">{j.role}</p>
      {(j.team || j.note) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {j.team && <Chip>{j.team}</Chip>}
          {j.note && <Chip tone="quiet">{j.note}</Chip>}
        </div>
      )}
      <ul className="mt-6 space-y-3.5 border-t border-white/[0.08] pt-6">
        {j.bullets.map((b, i) => (
          <li key={i} className="flex gap-3 text-[14.5px] leading-relaxed text-ink-2">
            <span className="mt-[9px] size-1 shrink-0 rounded-full bg-ember" />
            {b}
          </li>
        ))}
      </ul>
    </motion.article>
  );
}

function RoleList() {
  const job = useApp((s) => s.job);
  const set = useApp((s) => s.set);
  return (
    <ul className="pointer-events-auto space-y-1">
      {EXPERIENCE.map((j, i) => {
        const on = i === job;
        return (
          <li key={j.id}>
            <button
              onPointerEnter={() => set({ job: i, hover: `sched-${i}` })}
              onPointerLeave={() => set({ hover: null })}
              onFocus={() => set({ job: i })}
              onClick={() => set({ job: i })}
              className={`group relative flex w-full items-center gap-3.5 rounded-2xl py-2.5 pr-3 pl-2.5 text-left transition-colors duration-200 ${on ? "bg-white/[0.06]" : "hover:bg-white/[0.03]"}`}
            >
              <span
                className={`absolute top-3 bottom-3 left-0 w-[2px] rounded-full transition-all ${on ? "bg-ember opacity-100" : "opacity-0"}`}
              />
              <Logo src={j.logo} alt={j.org} size={32} scale={j.logoScale ?? 1} />
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-[14px] ${on ? "text-ink" : "text-ink-2"}`}>
                  {j.org}
                </span>
                <span className="block truncate text-[12px] text-ink-3">{j.role}</span>
              </span>
              <span className="label shrink-0 tabular-nums !text-[9.5px]">
                {j.start.slice(-4)}
                {j.end.slice(-4) !== j.start.slice(-4) ? `–${j.end === "Present" ? "now" : j.end.slice(-2)}` : ""}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function Work() {
  const narrow = useNarrow();
  const job = useApp((s) => s.job);
  const j = EXPERIENCE[job];

  if (narrow) {
    return (
      <section className="absolute inset-0">
        <RoomHeader n={2} kicker="Experience" className="absolute top-20 left-5">
          Where I&apos;ve <em>shipped</em>
        </RoomHeader>
        <Sheet>
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-4" data-rail>
            {EXPERIENCE.map((x, i) => (
              <button
                key={x.id}
                onClick={() => useApp.getState().set({ job: i })}
                className={`flex shrink-0 items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-[12.5px] ${i === job ? "border-ember/50 bg-ember/10 text-ink" : "border-white/10 text-ink-2"}`}
              >
                <Logo src={x.logo} alt={x.org} size={22} scale={x.logoScale ?? 1} />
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
            "linear-gradient(90deg, rgb(5 5 6 / 0.85), rgb(5 5 6 / 0.2) 34%, transparent 50%, rgb(5 5 6 / 0.3) 64%, rgb(5 5 6 / 0.85))",
        }}
      />

      <div className="absolute top-[14vh] left-[5vw] w-[min(380px,28vw)]">
        <RoomHeader n={2} kicker="Experience">
          Where I&apos;ve
          <br />
          <em>shipped</em>
        </RoomHeader>
        <div className="rise mt-8">
          <RoleList />
        </div>
      </div>

      <div className="glass rise-x pointer-events-auto absolute top-[14vh] right-[4vw] max-h-[calc(100vh-14vh-6.2rem-170px)] w-[min(480px,34vw)] overflow-y-auto rounded-[28px] p-8 scroll-thin" data-scroll>
        <AnimatePresence mode="wait">
          <Detail j={j} />
        </AnimatePresence>
      </div>

      <div className="glass rise absolute right-[4vw] bottom-[6.2rem] left-[calc(5vw+min(380px,28vw)+3vw)] rounded-[22px] px-6 pt-4 pb-2">
        <div className="label mb-2 flex justify-between">
          <span>Timeline</span>
          <span className="text-ink-2">
            {EXPERIENCE.at(-1)?.start} → now · {EXPERIENCE.length} roles
          </span>
        </div>
        <Timeline />
      </div>
    </section>
  );
}
