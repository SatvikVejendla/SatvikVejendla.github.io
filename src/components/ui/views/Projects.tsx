"use client";

import { motion } from "motion/react";
import { cycle, visible } from "@/lib/cycle";
import { PROJECTS, type Project } from "@/lib/data";
import { useApp } from "@/lib/store";
import { ArrowUpRight, ChevronDown, ChevronUp, Github } from "../icons";
import { Chip, pad, RoomHeader, Sheet, SheetHeader, UPRIGHT, useNarrow } from "./shared";

/** A finished project needs no saying so. */
const STATUS: Record<Project["status"], string | null> = {
  COMPLETE: null,
  IN_PROGRESS: "In progress",
  RESEARCH: "Research",
  DEPLOYED: "Live",
  LAUNCHED: "Launched",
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
    <div className="no-scrollbar pointer-events-auto flex flex-wrap gap-1.5 max-md:-mx-5 max-md:flex-nowrap max-md:overflow-x-auto max-md:px-5" data-rail>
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
            className={`tag shrink-0 transition-colors max-md:!px-3 max-md:!py-2.5 max-md:!text-[12px] ${on ? "tag-hot" : "hover:border-white/30 hover:text-ink"}`}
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
  const list = visible(filter);
  const k = Math.max(0, list.findIndex((x) => x.i === project));
  return (
    <div className="pointer-events-auto flex shrink-0 items-center border border-white/15">
      <button onClick={() => cycle(-1)} aria-label="Previous project" className="grid size-[clamp(32px,min(2.6vw,4.2vh),46px)] max-md:h-9 max-md:w-11 place-items-center text-ink-2 hover:bg-white/5 hover:text-ink">
        <ChevronUp className="size-[45%] -rotate-90" />
      </button>
      <span className="border-x border-white/15 px-[0.8em] font-mono text-[clamp(12px,min(0.95vw,1.5vh),17px)] whitespace-nowrap text-ink-2 tabular-nums">
        {pad(k + 1)} / {pad(list.length)}
      </span>
      <button onClick={() => cycle(1)} aria-label="Next project" className="grid size-[clamp(32px,min(2.6vw,4.2vh),46px)] max-md:h-9 max-md:w-11 place-items-center text-ink-2 hover:bg-white/5 hover:text-ink">
        <ChevronDown className="size-[45%] -rotate-90" />
      </button>
    </div>
  );
}

const SMALL = "!text-[clamp(11.5px,min(0.92vw,1.5vh),17px)]";

function Feature({ p }: { p: Project }) {
  const live = p.status === "DEPLOYED" || p.status === "IN_PROGRESS";
  const bullets = p.bullets.length > 1 || p.bullets[0] !== p.tagline ? p.bullets.slice(0, 4) : [];
  // The wordiest few are set a size down, to fit without scrolling.
  const long = bullets.join("").length > 430;
  return (
    // Keyed, so the old project is gone the moment another is picked.
    <motion.article
      key={p.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
    >
      <h3 className="wide text-[clamp(28px,min(3vw,4.8vh),62px)] leading-[0.98] font-extrabold tracking-[-0.02em] text-balance uppercase">
        {p.name}
      </h3>
      <div className="mt-[1.4vh] flex items-center justify-between gap-5 max-md:flex-wrap max-md:justify-start max-md:gap-x-2 max-md:gap-y-3">
        <p className="max-md:basis-full text-[clamp(16px,min(1.35vw,2.2vh),27px)] leading-snug text-ink">{p.tagline}</p>
        {realLink(p.links.live) && (
          <a href={p.links.live} target="_blank" rel="noreferrer" className="btn btn-hot pointer-events-auto shrink-0">
            Visit live <ArrowUpRight className="size-3.5" />
          </a>
        )}
        {realLink(p.links.github) && (
          <a href={p.links.github} target="_blank" rel="noreferrer" className="btn pointer-events-auto shrink-0">
            <Github className="size-3.5" /> Source
          </a>
        )}
        {realLink(p.links.docs) && (
          <a href={p.links.docs} target="_blank" rel="noreferrer" className="btn pointer-events-auto shrink-0">
            Docs <ArrowUpRight className="size-3.5" />
          </a>
        )}
      </div>
      {bullets.length > 0 && (
        <div className="mt-[2vh]">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="h-px origin-left bg-ember"
          />
          <ul
            className={`leading-[1.42] text-ink-2 ${long ? "text-[clamp(14.5px,min(1.1vw,1.72vh),21px)]" : "text-[clamp(15.5px,min(1.25vw,2vh),25px)]"}`}
          >
            {bullets.map((b, k) => (
              <motion.li
                key={k}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3, delay: 0.06 + k * 0.05 }}
                className="relative pt-[0.6em] pl-[1.7em]"
              >
                {/* The trunk runs on past every branch but the last. */}
                <span className={`absolute top-0 left-0 w-px bg-ember ${k === bullets.length - 1 ? "h-[1.31em]" : "bottom-0"}`} />
                <span className="absolute top-[1.31em] left-0 h-px w-[1.05em] bg-ember" />
                {b}
              </motion.li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-[2.2vh] flex flex-wrap items-center gap-1.5">
        {STATUS[p.status] && (
          <Chip tone={live ? "ember" : "default"} className={live ? SMALL : `${SMALL} !border-white/40 !text-ink`}>
            {live && <span className="led !size-[5px]" />}
            {STATUS[p.status]}
          </Chip>
        )}
        {p.tech.map((t) => (
          <Chip key={t} className={SMALL}>
            {t}
          </Chip>
        ))}
      </div>
    </motion.article>
  );
}

/** What kind of project it is and when, over its name. */
function Kind({ p }: { p: Project }) {
  return (
    <p className="font-mono text-[clamp(12.5px,min(1.02vw,1.65vh),19px)] whitespace-nowrap text-ember-2">
      {pretty(p.category)} <span className="text-ink-3">·</span> <span className="text-ink-2">{p.date}</span>
    </p>
  );
}

/** Upright tablet: the chips are small on screen, so list the projects too. A phone has the pager and a sideways swipe. */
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
  const narrow = useNarrow(UPRIGHT);
  const project = useApp((s) => s.project);
  const p = PROJECTS[project];

  if (narrow) {
    return (
      <section className="absolute inset-0">
        <SheetHeader n={3}>
          Things I&apos;ve <em>built</em>
        </SheetHeader>
        <Sheet className="md:!block" showing={project}>
          <Filters />
          <div className="mt-3 max-md:hidden">
            <List />
          </div>
          <div className="mt-4 flex items-center justify-between gap-4">
            <Kind p={p} />
            <Pager />
          </div>
          <div className="mt-3">
            <Feature p={p} />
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
          background: "linear-gradient(90deg, rgb(6 6 7 / 0.96) 0%, rgb(6 6 7 / 0.88) 36%, transparent 54%)",
        }}
      />
      <div className="absolute top-[10.5vh] bottom-[5.6rem] left-[5vw] flex w-[42vw] flex-col">
        <RoomHeader n={3} bare size="text-[clamp(38px,min(4.9vw,7.4vh),104px)]">
          Things I&apos;ve
          <br />
          <em>built</em>
        </RoomHeader>
        <div className="rise mt-[2.6vh] flex items-center justify-between gap-6 border-t border-white/10 pt-[1.8vh]">
          <Kind p={p} />
          <Pager />
        </div>
        <div className="rise-2 scroll-thin pointer-events-auto mt-[1.2vh] min-h-0 flex-1 overflow-y-auto pr-3 pb-7 [mask-image:linear-gradient(#000_calc(100%-28px),transparent)]" data-scroll>
          <Feature p={p} />
        </div>
      </div>
    </section>
  );
}
