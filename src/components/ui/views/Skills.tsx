"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef } from "react";
import { screen } from "@/lib/anchors";
import { SKILL_CLUSTERS } from "@/lib/data";
import { useApp } from "@/lib/store";
import { RoomHeader, Sheet, useNarrow } from "./shared";

const title = (s: string) =>
  s === "AI / ML" ? "AI / ML" : s.split(" ").map((w) => (w === "&" || w === "DB" ? w : w[0] + w.slice(1).toLowerCase())).join(" ");

/** One tag per GPC, pinned to the cluster it names. */
function Tags() {
  const skill = useApp((s) => s.skill);
  const set = useApp((s) => s.set);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      SKILL_CLUSTERS.forEach((_, i) => {
        const a = screen[`gpc-${i}`];
        const el = refs.current[i];
        if (a && el) el.style.transform = `translate3d(${a.x}px, ${a.y}px, 0) translate(-50%, -50%)`;
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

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
            className={`pointer-events-auto absolute top-0 left-0 flex flex-col items-center gap-0.5 rounded-2xl px-3.5 py-2 text-center transition-[background,border-color,box-shadow] duration-300 ${on ? "border border-ember/60 bg-[#1b0e08]/85 shadow-[0_0_40px_-6px_rgb(255_90_31/0.7)]" : "glass-soft hover:bg-white/10"}`}
          >
            <span className={`font-mono text-[9.5px] tracking-widest ${on ? "text-ember" : "text-ink-3"}`}>
              GPC{i}
            </span>
            <span className={`text-[13px] font-medium whitespace-nowrap ${on ? "text-ink" : "text-ink-2"}`}>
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
        variants={{ show: { transition: { staggerChildren: 0.025 } }, hide: {} }}
      >
        <div className="flex items-baseline gap-3">
          <motion.h3
            variants={{ hide: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
            className="display text-[clamp(36px,3.6vw,60px)] italic text-ember-2"
          >
            {title(c.label)}
          </motion.h3>
          <span className="label">
            {c.skills.length} · {c.sublabel}
          </span>
        </div>
        <ul className="mt-6 flex flex-wrap gap-x-2 gap-y-2.5">
          {c.skills.map((s) => (
            <motion.li
              key={s}
              variants={{
                hide: { opacity: 0, y: 12, filter: "blur(6px)" },
                show: { opacity: 1, y: 0, filter: "blur(0px)" },
              }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="glass rounded-xl px-3.5 py-2 text-[clamp(14px,1.15vw,17px)] text-ink"
            >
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
    <div className="pointer-events-auto grid grid-cols-2 gap-1.5 sm:grid-cols-3">
      {SKILL_CLUSTERS.map((c, i) => {
        const on = i === skill;
        return (
          <button
            key={c.id}
            onPointerEnter={() => set({ skill: i, hover: `gpc-${i}` })}
            onPointerLeave={() => set({ hover: null })}
            onClick={() => set({ skill: i })}
            className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-[12.5px] transition-colors ${on ? "border-ember/50 bg-ember/10 text-ink" : "border-white/[0.08] text-ink-2 hover:border-white/20"}`}
          >
            {title(c.label)}
            <span className={`font-mono text-[10px] ${on ? "text-ember-2" : "text-ink-3"}`}>
              {c.skills.length}
            </span>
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
        <RoomHeader n={4} kicker="Skills" className="absolute top-20 left-5">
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
        style={{
          background: "linear-gradient(90deg, rgb(5 5 6 / 0.92) 0%, rgb(5 5 6 / 0.6) 34%, transparent 52%)",
        }}
      />
      <Tags />
      <div className="absolute top-[14vh] left-[5vw] w-[min(560px,40vw)]">
        <RoomHeader n={4} kicker="Skills">
          The <em>toolkit</em>
        </RoomHeader>
        <p className="rise mt-5 max-w-[26rem] text-[15px] leading-relaxed text-ink-2">
          {total} tools across six clusters — each one a GPC on the die. Point at a cluster to
          light it up.
        </p>
        <div className="rise-2 mt-10 min-h-[260px]">
          <Wall />
        </div>
        <div className="rise mt-8">
          <Switcher />
        </div>
      </div>
    </section>
  );
}
