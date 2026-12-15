"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef } from "react";
import { PROJECTS, type Project } from "@/lib/data";
import { useApp } from "@/lib/store";
import { ArrowUpRight, Github } from "../icons";
import { Chip, RoomHeader, Sheet, spot, useNarrow } from "./shared";

const STATUS: Record<Project["status"], string> = {
  COMPLETE: "Complete",
  IN_PROGRESS: "In progress",
  RESEARCH: "Research",
  DEPLOYED: "Live",
};

const CATS = ["ALL", ...Array.from(new Set(PROJECTS.map((p) => p.category)))];
const pretty = (c: string) =>
  c === "ALL" ? "All" : c === "LLM" || c === "NLP" || c === "AI" ? c : c[0] + c.slice(1).toLowerCase();

const realLink = (u?: string) => !!u && u !== "#";

function Filters() {
  const filter = useApp((s) => s.filter);
  const project = useApp((s) => s.project);
  const set = useApp((s) => s.set);
  return (
    <div className="no-scrollbar pointer-events-auto flex gap-1.5 overflow-x-auto" data-rail>
      {CATS.map((c) => {
        const on = c === filter;
        const n = c === "ALL" ? PROJECTS.length : PROJECTS.filter((p) => p.category === c).length;
        return (
          <button
            key={c}
            onClick={() => {
              const first = PROJECTS.findIndex((p) => c === "ALL" || p.category === c);
              const keep = c === "ALL" || PROJECTS[project].category === c;
              set({ filter: c, project: keep ? project : first });
            }}
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] transition-colors ${on ? "border-ember/50 bg-ember/10 text-ink" : "border-white/10 text-ink-2 hover:border-white/20 hover:text-ink"}`}
          >
            {pretty(c)}
            <span className={`font-mono text-[10px] ${on ? "text-ember-2" : "text-ink-3"}`}>{n}</span>
          </button>
        );
      })}
    </div>
  );
}

function Feature({ p, i }: { p: Project; i: number }) {
  return (
    <motion.article
      key={p.id}
      initial={{ opacity: 0, y: 16, filter: "blur(8px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, y: -12, filter: "blur(8px)" }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11px] text-ember">P/{String(i + 1).padStart(2, "0")}</span>
        <Chip tone={p.status === "DEPLOYED" || p.status === "IN_PROGRESS" ? "ember" : "default"}>
          {(p.status === "DEPLOYED" || p.status === "IN_PROGRESS") && (
            <span className="live-dot !size-[5px]" />
          )}
          {STATUS[p.status]}
        </Chip>
        <Chip tone="quiet">{pretty(p.category)}</Chip>
        <span className="label ml-1">{p.date}</span>
      </div>
      <h3 className="display mt-5 text-[clamp(40px,4.4vw,76px)]">{p.name}</h3>
      <p className="mt-3 max-w-[34rem] font-serif text-[clamp(19px,1.5vw,24px)] leading-snug text-ink-2 italic">
        {p.tagline}
      </p>
      {p.bullets.length > 1 || p.bullets[0] !== p.tagline ? (
        <ul className="mt-6 max-w-[36rem] space-y-2.5">
          {p.bullets.slice(0, 4).map((b, k) => (
            <li key={k} className="flex gap-3 text-[14px] leading-relaxed text-ink-2">
              <span className="mt-[9px] size-1 shrink-0 rounded-full bg-ember" />
              {b}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-6 flex flex-wrap gap-1.5">
        {p.tech.map((t) => (
          <Chip key={t}>{t}</Chip>
        ))}
      </div>
      {(realLink(p.links.live) || realLink(p.links.github)) && (
        <div className="pointer-events-auto mt-6 flex gap-2">
          {realLink(p.links.live) && (
            <a
              href={p.links.live}
              target="_blank"
              rel="noreferrer"
              className="flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-[13px] font-medium text-black transition-transform hover:-translate-y-0.5"
            >
              Visit live <ArrowUpRight className="size-3.5" />
            </a>
          )}
          {realLink(p.links.github) && (
            <a
              href={p.links.github}
              target="_blank"
              rel="noreferrer"
              className="glass-soft flex h-10 items-center gap-2 rounded-full px-4 text-[13px] text-ink transition-colors hover:bg-white/10"
            >
              <Github className="size-3.5" /> Source
            </a>
          )}
        </div>
      )}
    </motion.article>
  );
}

/** A filmstrip of every bank. Pointing at a tile heats its channel on the die. */
function Rail() {
  const project = useApp((s) => s.project);
  const filter = useApp((s) => s.filter);
  const set = useApp((s) => s.set);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>(`[data-i="${project}"]`);
    el?.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
  }, [project]);

  return (
    <div
      ref={ref}
      data-rail
      className="no-scrollbar rail-mask pointer-events-auto -mx-[5vw] flex snap-x gap-2.5 overflow-x-auto px-[5vw] py-1"
    >
      {PROJECTS.map((p, i) => {
        const on = i === project;
        const match = filter === "ALL" || p.category === filter;
        return (
          <button
            key={p.id}
            data-i={i}
            onPointerMove={spot}
            onPointerEnter={() => set({ hover: `hbm-${i}` })}
            onPointerLeave={() => set({ hover: null })}
            onClick={() => set({ project: i })}
            className={`spot glass group relative flex h-[112px] w-[208px] shrink-0 snap-start flex-col justify-between rounded-2xl p-4 text-left transition-[opacity,transform,border-color] duration-300 ${on ? "!border-ember/60 -translate-y-1" : "hover:-translate-y-0.5"} ${match ? "" : "opacity-30"}`}
          >
            <span className="flex items-center justify-between">
              <span className={`font-mono text-[10px] ${on ? "text-ember" : "text-ink-3"}`}>
                {String(i + 1).padStart(2, "0")} · {p.bank}
              </span>
              <span className="font-mono text-[10px] text-ink-3">{p.date.slice(-4)}</span>
            </span>
            <span>
              <span className={`block text-[15px] leading-tight font-medium ${on ? "text-ink" : "text-ink-2 group-hover:text-ink"}`}>
                {p.name}
              </span>
              <span className="mt-1 block truncate text-[11.5px] text-ink-3">{p.tech.slice(0, 3).join(" · ")}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Projects() {
  const narrow = useNarrow();
  const project = useApp((s) => s.project);
  const p = PROJECTS[project];

  if (narrow) {
    return (
      <section className="absolute inset-0">
        <RoomHeader n={3} kicker="Projects" className="absolute top-20 left-5">
          Things I&apos;ve <em>built</em>
        </RoomHeader>
        <Sheet>
          <Filters />
          <div className="mt-4">
            <Rail />
          </div>
          <div className="mt-6">
            <AnimatePresence mode="wait">
              <Feature p={p} i={project} />
            </AnimatePresence>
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
          background:
            "linear-gradient(90deg, rgb(5 5 6 / 0.95) 0%, rgb(5 5 6 / 0.8) 34%, transparent 58%), linear-gradient(0deg, rgb(5 5 6 / 0.85) 0%, transparent 34%)",
        }}
      />

      <div className="absolute top-[13vh] left-[5vw] flex w-[44vw] flex-col">
        <div className="flex items-end justify-between gap-6">
          <RoomHeader n={3} kicker="Projects">
            Things I&apos;ve <em>built</em>
          </RoomHeader>
        </div>
        <div className="rise mt-6">
          <Filters />
        </div>
        <div className="rise-2 mt-9 max-h-[44vh] overflow-y-auto pr-4 scroll-thin pointer-events-auto" data-scroll>
          <AnimatePresence mode="wait">
            <Feature p={p} i={project} />
          </AnimatePresence>
        </div>
      </div>

      <div className="rise absolute inset-x-[5vw] bottom-[6.2rem]">
        <Rail />
      </div>
    </section>
  );
}
