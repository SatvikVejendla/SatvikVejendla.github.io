"use client";

import { motion } from "motion/react";
import { SKILL_CLUSTERS } from "@/lib/data";
import { useApp } from "@/lib/store";
import { RoomHeader, Sheet, SheetHeader, UPRIGHT, useNarrow, usePin } from "./shared";

const title = (s: string) =>
  s === "AI / ML"
    ? "AI / ML"
    : s
        .split(" ")
        .map((w) => (w === "&" || w === "DB" ? w : w[0] + w.slice(1).toLowerCase()))
        .join(" ");

/**
 * One tag per cluster, lying on the die over the cluster it names. Pointing at
 * one picks it. `level` keeps them straight: a phone sees the die side on.
 */
function Tags({ level = false }: { level?: boolean }) {
  const skill = useApp((s) => s.skill);
  const set = useApp((s) => s.set);
  const refs = usePin<HTMLButtonElement>(
    SKILL_CLUSTERS.map((_, i) => `gpc-${i}`),
    (el, p) => {
      el.style.transform = `matrix(1, ${level ? 0 : p.rise}, ${level ? 0 : p.lean}, 1, ${p.x}, ${p.y}) translate(-50%, -50%)`;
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
            aria-pressed={on}
            onPointerEnter={() => set({ skill: i, hover: `gpc-${i}` })}
            onPointerLeave={() => set({ hover: null })}
            onFocus={() => set({ skill: i })}
            onClick={() => set({ skill: i })}
            className={`panel pointer-events-auto !absolute top-0 left-0 origin-top-left px-[0.6em] py-[0.55em] [font-family:var(--font-display)] text-[clamp(13px,min(1.24vw,2vh),30px)] leading-none font-bold whitespace-nowrap uppercase transition-colors duration-200 max-md:px-2 max-md:py-2 max-md:text-[11.5px] ${on ? "panel-hot !bg-[#170b06]/90 text-ember-2" : "text-ink"}`}
          >
            {c.label}
          </button>
        );
      })}
    </>
  );
}

/** The picked cluster's tools, broken out in two columns off a bar under its name. */
function Tools() {
  const skill = useApp((s) => s.skill);
  const c = SKILL_CLUSTERS[skill];
  const half = Math.ceil(c.skills.length / 2);
  return (
    // Keyed, so the old list is gone the moment another cluster is picked.
    <motion.div
      key={c.id}
      initial="hide"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.03 } }, hide: {} }}
    >
      <div className="flex items-baseline justify-between gap-4 pb-[clamp(10px,1.5vh,20px)]">
        <h3 className="wide text-[clamp(24px,min(2.7vw,4.3vh),56px)] leading-none font-extrabold uppercase">{c.label}</h3>
        <span className="font-mono text-[clamp(12px,min(1.05vw,1.7vh),20px)] whitespace-nowrap text-ember-2">
          {c.skills.length} tools
        </span>
      </div>
      <motion.div
        variants={{ hide: { scaleX: 0 }, show: { scaleX: 1 } }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="h-px origin-left bg-ember"
      />
      <div className="grid grid-cols-[1fr_1fr] items-start gap-x-3 text-[clamp(12px,3.9vw,16px)] md:text-[clamp(16px,min(1.65vw,2.7vh),34px)] leading-none">
        {[c.skills.slice(0, half), c.skills.slice(half)].map((list, k) => (
          <ul key={k} className="relative pt-[0.35em]">
            {/* Down from the bar to the last branch, and no further. */}
            <motion.span
              variants={{ hide: { scaleY: 0 }, show: { scaleY: 1 } }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="absolute top-0 bottom-[0.85em] left-0 w-px origin-top bg-ember"
            />
            {list.map((s) => (
              <motion.li
                key={s}
                variants={{ hide: { opacity: 0, x: -8 }, show: { opacity: 1, x: 0 } }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="flex h-[1.7em] items-center font-medium whitespace-nowrap text-ink"
              >
                <span className="mr-[0.55em] h-px w-[0.9em] shrink-0 bg-ember" />
                {s}
              </motion.li>
            ))}
          </ul>
        ))}
      </div>
    </motion.div>
  );
}

/** Upright tablets have no room for tags on the die, so the clusters are picked from a grid. */
function Switcher() {
  const skill = useApp((s) => s.skill);
  const set = useApp((s) => s.set);
  return (
    <div className="pointer-events-auto grid grid-cols-2 gap-px border border-white/10 bg-white/10">
      {SKILL_CLUSTERS.map((c, i) => {
        const on = i === skill;
        return (
          <button
            key={c.id}
            onClick={() => set({ skill: i })}
            className={`px-3 py-2.5 text-left text-[15px] font-medium transition-colors ${on ? "bg-ember text-black" : "bg-[#09090a] text-ink-2"}`}
          >
            {title(c.label)}
          </button>
        );
      })}
    </div>
  );
}

export function Skills() {
  const narrow = useNarrow(UPRIGHT);
  const phone = useNarrow();
  const skill = useApp((s) => s.skill);
  const total = SKILL_CLUSTERS.reduce((n, c) => n + c.skills.length, 0);

  if (narrow) {
    return (
      <section className="absolute inset-0">
        {phone && <Tags level />}
        <SheetHeader n={4}>
          The <em>toolkit</em>
        </SheetHeader>
        <Sheet className="md:!block" showing={skill}>
          {phone ? <p className="text-[14.5px] text-ink-2">{`${total} tools in six clusters.`}</p> : <Switcher />}
          <div className="mt-6 max-md:mt-4">
            <Tools />
          </div>
        </Sheet>
      </section>
    );
  }

  return (
    <section className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{ background: "linear-gradient(90deg, rgb(6 6 7 / 0.96) 0%, rgb(6 6 7 / 0.86) 32%, transparent 52%)" }}
      />
      <Tags />
      <div className="absolute top-[11.5vh] left-[5vw] w-[38vw]">
        <RoomHeader n={4} bare size="text-[clamp(44px,min(5.6vw,8.8vh),112px)]">
          The
          <br />
          <em>toolkit</em>
        </RoomHeader>
        <p className="rise mt-[2.4vh] max-w-[25em] text-[clamp(16px,min(1.35vw,2.2vh),27px)] leading-relaxed text-ink-2">
          {`${total} tools in six clusters.`}
        </p>
        <div className="rise-2 mt-[4.4vh]">
          <Tools />
        </div>
      </div>
    </section>
  );
}
