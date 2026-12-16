"use client";

import { AnimatePresence, motion } from "motion/react";
import { PROJECTS, type Project } from "@/lib/data";
import { useApp } from "@/lib/store";
import { ArrowUpRight, ChevronDown, ChevronUp, Github } from "../icons";
import { Chip, pad, RoomHeader, Sheet, useNarrow } from "./shared";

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

/** Projects in the current filter, in board order. */
function visible(filter: string) {
  return PROJECTS.map((p, i) => ({ p, i })).filter(({ p }) => filter === "ALL" || p.category === filter);
}

function Filters() {
  const filter = useApp((s) => s.filter);
  const project = useApp((s) => s.project);
  const set = useApp((s) => s.set);
  return (
    <div className="no-scrollbar pointer-events-auto flex flex-wrap gap-1.5" data-rail>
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
            className={`tag transition-colors ${on ? "tag-hot" : "hover:border-white/30 hover:text-ink"}`}
          >
            {pretty(c)}
            <span className={on ? "text-ember" : "text-ink-3"}>{n}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Step through the projects in the current filter. */
function Pager() {
  const project = useApp((s) => s.project);
  const filter = useApp((s) => s.filter);
  const set = useApp((s) => s.set);
  const list = visible(filter);
  const k = Math.max(0, list.findIndex((x) => x.i === project));
  const go = (d: number) => set({ project: list[(k + d + list.length) % list.length].i });
  return (
    <div className="pointer-events-auto flex shrink-0 items-center border border-white/15">
      <button onClick={() => go(-1)} aria-label="Previous project" className="grid size-8 place-items-center text-ink-2 hover:bg-white/5 hover:text-ink">
        <ChevronUp className="size-3.5 -rotate-90" />
      </button>
      <span className="border-x border-white/15 px-2.5 font-mono text-[11px] whitespace-nowrap text-ink-2 tabular-nums">
        {pad(k + 1)} / {pad(list.length)}
      </span>
      <button onClick={() => go(1)} aria-label="Next project" className="grid size-8 place-items-center text-ink-2 hover:bg-white/5 hover:text-ink">
        <ChevronDown className="size-3.5 -rotate-90" />
      </button>
    </div>
  );
}

function Feature({ p, i }: { p: Project; i: number }) {
  const live = p.status === "DEPLOYED" || p.status === "IN_PROGRESS";
  return (
    <motion.article
      key={p.id}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11px] text-ember">
          U{i + 2} · {p.bank}
        </span>
        <Chip tone={live ? "ember" : "default"}>
          {live && <span className="led !size-[5px]" />}
          {STATUS[p.status]}
        </Chip>
        <Chip tone="quiet">{pretty(p.category)}</Chip>
        <span className="label ml-1">{p.date}</span>
      </div>
      <h3 className="wide mt-4 text-[clamp(30px,3.1vw,52px)] leading-[0.95] font-extrabold tracking-[-0.02em] uppercase">
        {p.name}
      </h3>
      <p className="mt-3 max-w-[34rem] text-[clamp(16px,1.2vw,19px)] leading-snug text-ink">{p.tagline}</p>
      {p.bullets.length > 1 || p.bullets[0] !== p.tagline ? (
        <ul className="mt-5 max-w-[36rem] space-y-2">
          {p.bullets.slice(0, 4).map((b, k) => (
            <li key={k} className="flex gap-3.5 text-[15.5px] leading-relaxed text-ink-2">
              <span className="mt-[10px] size-[6px] shrink-0 bg-ember" />
              {b}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-5 flex flex-wrap gap-1.5">
        {p.tech.map((t) => (
          <Chip key={t}>{t}</Chip>
        ))}
      </div>
      {(realLink(p.links.live) || realLink(p.links.github)) && (
        <div className="pointer-events-auto mt-6 flex gap-2">
          {realLink(p.links.live) && (
            <a href={p.links.live} target="_blank" rel="noreferrer" className="btn btn-hot">
              Visit live <ArrowUpRight className="size-3.5" />
            </a>
          )}
          {realLink(p.links.github) && (
            <a href={p.links.github} target="_blank" rel="noreferrer" className="btn">
              <Github className="size-3.5" /> Source
            </a>
          )}
        </div>
      )}
    </motion.article>
  );
}

/** Phone: the chips are small on screen, so list the projects too. */
function List() {
  const project = useApp((s) => s.project);
  const filter = useApp((s) => s.filter);
  const set = useApp((s) => s.set);
  return (
    <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5" data-rail>
      {visible(filter).map(({ p, i }) => (
        <button key={p.id} onClick={() => set({ project: i })} className={`tag shrink-0 ${i === project ? "tag-hot" : ""}`}>
          {p.name}
        </button>
      ))}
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
        <RoomHeader n={3} className="absolute top-20 left-5" size="text-[40px]">
          Things I&apos;ve <em>built</em>
        </RoomHeader>
        <Sheet>
          <Filters />
          <div className="mt-3">
            <List />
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
          background: "linear-gradient(90deg, rgb(6 6 7 / 0.96) 0%, rgb(6 6 7 / 0.86) 34%, transparent 52%)",
        }}
      />

      <div className="absolute top-[12vh] bottom-[6.4rem] left-[5vw] flex w-[min(620px,42vw)] flex-col">
        <RoomHeader n={3}>
          Things I&apos;ve <em>built</em>
        </RoomHeader>
        <div className="rise mt-6 flex items-start justify-between gap-6">
          <Filters />
          <Pager />
        </div>
        <div className="rise-2 pointer-events-auto mt-7 min-h-0 flex-1 overflow-y-auto border-t border-white/10 pt-6 pr-4 scroll-thin" data-scroll>
          <AnimatePresence mode="wait">
            <Feature p={p} i={project} />
          </AnimatePresence>
        </div>
      </div>

    </section>
  );
}
