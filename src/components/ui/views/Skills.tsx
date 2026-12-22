"use client";

import { AnimatePresence, motion } from "motion/react";
import { SKILL_CLUSTERS } from "@/lib/data";
import { useApp } from "@/lib/store";
import { pad, RoomHeader, Sheet, useNarrow, usePin } from "./shared";

const title = (s: string) =>
  s === "AI / ML"
    ? "AI / ML"
    : s
        .split(" ")
        .map((w) => (w === "&" || w === "DB" ? w : w[0] + w.slice(1).toLowerCase()))
        .join(" ");

/** One tag per GPC, pinned to the cluster it names. */
function Tags() {
  const skill = useApp((s) => s.skill);
  const set = useApp((s) => s.set);
  const refs = usePin<HTMLButtonElement>(
    SKILL_CLUSTERS.map((_, i) => `gpc-${i}`),
    (el, p) => {
      el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%)`;
    },
  );
  return (
    <>
      {SKILL_CLUSTERS.map((c, i) => {
        const on = i === skill;
        return (
          <button
            key={c.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            onPointerEnter={() => set({ skill: i, hover: `gpc-${i}` })}
            onPointerLeave={() => set({ hover: null })}
            onClick={() => set({ skill: i })}
            className={`pointer-events-auto absolute top-0 left-0 flex items-stretch transition-colors duration-200 ${on ? "border border-ember bg-[#170b06]/90" : "outline-box hover:border-white/40"}`}
          >
            <span className={`grid place-items-center px-1.5 font-mono text-[9.5px] ${on ? "bg-ember text-black" : "border-r border-white/10 text-ink-3"}`}>
              GPC{i}
            </span>
            <span className={`px-2.5 py-1.5 text-[12.5px] font-medium whitespace-nowrap ${on ? "text-ink" : "text-ink-2"}`}>
              {title(c.label)}
            </span>
          </button>
        );
      })}
    </>
  );
}

function Wall() {
  const skill = useApp((s) => s.skill);
  const c = SKILL_CLUSTERS[skill];
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={c.id}
        initial="hide"
        animate="show"
        exit="hide"
        variants={{ show: { transition: { staggerChildren: 0.022 } }, hide: {} }}
      >
        <div className="flex items-baseline justify-between gap-3 border-b border-white/10 pb-3">
          <motion.h3
            variants={{ hide: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}
            className="wide text-[clamp(22px,2.2vw,34px)] leading-none font-extrabold uppercase"
          >
            {title(c.label)}
          </motion.h3>
          <span className="label">
            {pad(c.skills.length)} · {c.sublabel}
          </span>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-x-6 sm:grid-cols-3">
          {c.skills.map((s, k) => (
            <motion.li
              key={s}
              variants={{ hide: { opacity: 0, x: -6 }, show: { opacity: 1, x: 0 } }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-baseline gap-2.5 border-b border-white/[0.06] py-2 text-[clamp(14px,1.1vw,16px)] text-ink"
            >
              <span className="font-mono text-[10px] text-ink-3">{pad(k + 1)}</span>
              {s}
            </motion.li>
          ))}
        </ul>
      </motion.div>
    </AnimatePresence>
  );
}

function Switcher() {
  const skill = useApp((s) => s.skill);
  const set = useApp((s) => s.set);
  return (
    <div className="pointer-events-auto grid grid-cols-2 gap-px border border-white/10 bg-white/10 sm:grid-cols-3">
      {SKILL_CLUSTERS.map((c, i) => {
        const on = i === skill;
        return (
          <button
            key={c.id}
            onPointerEnter={() => set({ skill: i, hover: `gpc-${i}` })}
            onPointerLeave={() => set({ hover: null })}
            onClick={() => set({ skill: i })}
            className={`flex items-center justify-between px-3 py-2.5 text-left text-[12.5px] transition-colors ${on ? "bg-ember text-black" : "bg-[#09090a] text-ink-2 hover:text-ink"}`}
          >
            {title(c.label)}
            <span className={`font-mono text-[10px] ${on ? "text-black/60" : "text-ink-3"}`}>GPC{i}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Skills() {
  const narrow = useNarrow();
  const total = SKILL_CLUSTERS.reduce((n, c) => n + c.skills.length, 0);

  if (narrow) {
    return (
      <section className="absolute inset-0">
        <RoomHeader n={4} className="absolute top-20 left-5" size="text-[40px]">
          The <em>toolkit</em>
        </RoomHeader>
        <Sheet>
          <Switcher />
          <div className="mt-6">
            <Wall />
          </div>
        </Sheet>
      </section>
    );
  }

  return (
    <section className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{ background: "linear-gradient(90deg, rgb(6 6 7 / 0.95) 0%, rgb(6 6 7 / 0.7) 34%, transparent 50%)" }}
      />
      <Tags />
      <div className="absolute top-[13vh] left-[5vw] w-[min(660px,40vw)]">
        <RoomHeader n={4} size="text-[clamp(40px,min(4.6vw,7.2vh),76px)]">
          The <em>toolkit</em>
        </RoomHeader>
        <p className="rise mt-5 max-w-[26rem] text-[14.5px] leading-relaxed text-ink-2">
          {total} tools in six clusters, each one a GPC on the die. Point at a cluster to light it.
        </p>
        <div className="rise mt-8">
          <Switcher />
        </div>
        <div className="rise-2 mt-8 min-h-[240px]">
          <Wall />
        </div>
      </div>
    </section>
  );
}
